const { spawn } = require('child_process');
const path = require('path');

const mode = process.argv[2] === 'dev' ? 'dev' : 'start';
const services = [
    { name: 'auth', dir: 'services/auth' },
    { name: 'property', dir: 'services/property' },
    { name: 'booking', dir: 'services/booking' },
    { name: 'gateway', dir: 'gateway' }
];

const children = services.map(({ name, dir }) => {
    const child = spawn('npm', ['run', mode], {
        cwd: path.join(__dirname, dir),
        shell: true,
        stdio: ['ignore', 'pipe', 'pipe']
    });

    child.stdout.on('data', chunk => {
        for (const line of chunk.toString().split(/\r?\n/)) {
            if (line) console.log(`[${name}] ${line}`);
        }
    });

    child.stderr.on('data', chunk => {
        for (const line of chunk.toString().split(/\r?\n/)) {
            if (line) console.error(`[${name}] ${line}`);
        }
    });

    return child;
});

function shutdown() {
    for (const child of children) {
        try { child.kill(); } catch {}
    }
    process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
