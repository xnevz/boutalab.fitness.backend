const Service = require('node-windows').Service;

// Create a service object pointing to index.js
const svc = new Service({
    name: 'Gym App',
    script: './dist/index.js'
});

// Listen for the "uninstall" event
svc.on('uninstall', function () {
    console.log('Uninstall complete. The Gym App service was successfully unregistered.');
});

// Uninstall the service
svc.uninstall();
