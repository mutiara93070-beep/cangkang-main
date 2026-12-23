@echo off
echo Menjalankan semua service Cangkang...

start "Auth Service (5001)" cmd /k "cd /d "%~dp0services\auth" && npm start"
start "Property Service (5002)" cmd /k "cd /d "%~dp0services\property" && npm start"
start "Booking Service (5003)" cmd /k "cd /d "%~dp0services\booking" && npm start"
start "API Gateway (5000)" cmd /k "cd /d "%~dp0gateway" && npm start"

echo Semua service dijalankan di jendela terpisah.
echo Buka http://localhost:5000 di browser.
