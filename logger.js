const fs = require('fs');
const path = require('path');

const logsDir = path.join(__dirname, 'logs');
if (!fs.existsSync(logsDir)) fs.mkdirSync(logsDir, { recursive: true });

function getLogFile() {
    const now = new Date();
    const date = now.toISOString().split('T')[0];
    return path.join(logsDir, `app-${date}.log`);
}

function formatTime() {
    const now = new Date();
    const pad = (n) => String(n).padStart(2, '0');
    return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}.${String(now.getMilliseconds()).padStart(3, '0')}`;
}

function write(level, message, meta) {
    const timestamp = formatTime();
    let logLine = `[${timestamp}] [${level}] ${message}`;
    if (meta !== undefined && meta !== null) {
        logLine += ' | ' + (typeof meta === 'string' ? meta : JSON.stringify(meta));
    }
    logLine += '\n';

    const logFile = getLogFile();
    fs.appendFileSync(logFile, logLine, 'utf8');

    // 日志文件超过50MB时归档
    try {
        const stats = fs.statSync(logFile);
        if (stats.size > 50 * 1024 * 1024) {
            const archivePath = logFile.replace('.log', `-${Date.now()}.log`);
            fs.renameSync(logFile, archivePath);
        }
    } catch (e) {
        // 忽略归档错误
    }
}

const logger = {
    info(message, meta) {
        console.log(message, meta !== undefined ? meta : '');
        write('INFO', message, meta);
    },
    warn(message, meta) {
        console.warn(message, meta !== undefined ? meta : '');
        write('WARN', message, meta);
    },
    error(message, meta) {
        console.error(message, meta !== undefined ? meta : '');
        write('ERROR', message, meta);
    },
    debug(message, meta) {
        write('DEBUG', message, meta);
    },
    http(message, meta) {
        write('HTTP', message, meta);
    }
};

module.exports = logger;
