@echo off
REM Windows: Doppelklick
call npm install || goto err
call npx expo install --fix || goto err
call npm run build:web || goto err
echo.
echo FERTIG. Ziehe den Ordner "dist" auf https://app.netlify.com/drop
pause
exit /b
:err
echo FEHLER. Schick mir den Text oben.
pause
