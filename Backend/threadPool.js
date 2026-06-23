/**
 * threadPool.js
 * Dynamic CPU-aware worker thread pool for ShadowMap OSINT scrapers.
 *
 * Strategy
 * ─────────
 *  • Detects total logical CPU cores via os.cpus().length
 *  • Reserves exactly 2 cores for OS / system processes
 *  • Allocates the remaining cores as the concurrency limit
 *  • Example: 8-core machine → 6 workers; 4-core machine → 2 workers
 *  • Minimum enforced: 1 worker (prevents divide-by-zero on 1-core VMs)
 *
 * Design
 * ──────
 *  Node.js worker_threads give true OS-level thread parallelism for I/O
 *  and CPU work. Each scraper task is serialised to JSON, dispatched into
 *  a Worker thread that dynamically requires the scraper module and runs it,
 *  then the result is posted back via parentPort.
 *
 *  The pool uses a simple FIFO queue: tasks wait if all workers are busy
 *  and are flushed automatically as workers free up.
 */

'use strict';

const os             = require('os');
const { Worker,
        isMainThread,
        parentPort,
        workerData } = require('worker_threads');
const path           = require('path');

// ─── CPU Core Calculation ────────────────────────────────────────────────────

const TOTAL_CORES     = os.cpus().length;
const RESERVED_CORES  = 2;                                   // always reserved for OS
const WORKER_COUNT    = Math.max(1, TOTAL_CORES - RESERVED_CORES);

console.log(
    `[ThreadPool] CPU cores detected: ${TOTAL_CORES} | ` +
    `Reserved for OS: ${RESERVED_CORES} | ` +
    `Allocated to scraper pool: ${WORKER_COUNT}`
);

// ─── Worker Thread Entry-Point ───────────────────────────────────────────────
// When this file is loaded AS a Worker (not the main thread), it picks up the
// task from workerData, executes the scraper, and posts the result back.

if (!isMainThread) {
    (async () => {
        try {
            const { scraperModulePath, fnName, username } = workerData;

            // Dynamically require the scraper module inside the worker thread
            const scraperModule = require(scraperModulePath);
            const scraperFn     = scraperModule[fnName];

            if (typeof scraperFn !== 'function') {
                throw new Error(`Export "${fnName}" is not a function in ${scraperModulePath}`);
            }

            const result = await scraperFn(username);
            parentPort.postMessage({ success: true, result });

        } catch (err) {
            parentPort.postMessage({
                success: false,
                error:   err.message,
                stack:   err.stack
            });
        }
    })();
}

// ─── Thread Pool Implementation ──────────────────────────────────────────────

/**
 * @typedef  {Object} PoolTask
 * @property {string}   scraperModulePath  Absolute path to the scraper module
 * @property {string}   fnName             Name of the exported async function
 * @property {string}   username           Target username to search
 * @property {Function} resolve            Promise resolve callback
 * @property {Function} reject             Promise reject callback
 */

class ScraperThreadPool {
    constructor(workerCount = WORKER_COUNT) {
        this.workerCount  = workerCount;
        this.activeWorkers = 0;
        /** @type {PoolTask[]} */
        this.queue        = [];

        console.log(`[ThreadPool] Pool initialised with ${this.workerCount} worker slot(s).`);
    }

    /**
     * Dispatches a single scraper task into the pool.
     * Returns a Promise that resolves once the Worker thread completes.
     *
     * @param {string} scraperModulePath  Absolute path to the scraper module file
     * @param {string} fnName             Exported function name (e.g. "checkGitHubUser")
     * @param {string} username           Username to look up
     * @returns {Promise<Object>}
     */
    dispatch(scraperModulePath, fnName, username) {
        return new Promise((resolve, reject) => {
            const task = { scraperModulePath, fnName, username, resolve, reject };
            this.queue.push(task);
            this._flush();
        });
    }

    /**
     * Internal: drains the task queue into available worker slots.
     * @private
     */
    _flush() {
        while (this.queue.length > 0 && this.activeWorkers < this.workerCount) {
            const task = this.queue.shift();
            this._runTask(task);
        }
    }

    /**
     * Internal: spawns a Worker thread for a single task.
     * @private
     * @param {PoolTask} task
     */
    _runTask(task) {
        this.activeWorkers++;

        const worker = new Worker(__filename, {   // re-use this same file as the worker entry
            workerData: {
                scraperModulePath: task.scraperModulePath,
                fnName:            task.fnName,
                username:          task.username
            }
        });

        worker.once('message', (payload) => {
            this.activeWorkers--;

            if (payload.success) {
                task.resolve(payload.result);
            } else {
                // Resolve with an error object rather than rejecting so that
                // one failed scraper never kills the whole aggregation.
                task.resolve({
                    platform: task.fnName,
                    username: task.username,
                    exists:   false,
                    error:    payload.error
                });
            }

            this._flush();   // Pick up the next waiting task
        });

        worker.once('error', (err) => {
            this.activeWorkers--;
            task.resolve({
                platform: task.fnName,
                username: task.username,
                exists:   false,
                error:    err.message
            });
            this._flush();
        });

        worker.once('exit', (code) => {
            if (code !== 0) {
                console.warn(`[ThreadPool] Worker exited with non-zero code: ${code}`);
            }
        });
    }

    /**
     * Convenience: dispatch multiple tasks simultaneously and wait for ALL to finish.
     * This is the primary method called by the route controller.
     *
     * @param {Array<{scraperModulePath: string, fnName: string}>} scrapers
     * @param {string} username
     * @returns {Promise<Object[]>} Array of result objects (one per scraper)
     */
    async runAll(scrapers, username) {
        const promises = scrapers.map(({ scraperModulePath, fnName }) =>
            this.dispatch(scraperModulePath, fnName, username)
        );

        // Promise.all fires all dispatches simultaneously; the pool's concurrency
        // cap ensures no more than WORKER_COUNT threads are active at once.
        return Promise.all(promises);
    }

    /** Exposes pool diagnostics for health-check endpoints */
    get stats() {
        return {
            totalCores:    TOTAL_CORES,
            reservedCores: RESERVED_CORES,
            workerSlots:   this.workerCount,
            activeWorkers: this.activeWorkers,
            queuedTasks:   this.queue.length
        };
    }
}

// Singleton pool shared across all requests
const pool = new ScraperThreadPool();

module.exports = { pool, WORKER_COUNT, TOTAL_CORES };
