@echo off
chcp 65001 >nul
title Firewall - Yangi Yil Slayd-shou
net session >nul 2>&1
if errorlevel 1 goto noadmin
netsh advfirewall firewall delete rule name="YangiYil Slideshow" >nul 2>&1
netsh advfirewall firewall add rule name="YangiYil Slideshow" dir=in action=allow protocol=TCP localport=80,8080 profile=any
echo.
echo  Tayyor! Televizor endi kompyuterga 80 (va 8080) port orqali ulana oladi.
echo.
pause
exit /b

:noadmin
echo.
echo  Bu faylni o'ng tugma bilan bosing va "Run as administrator"
echo  ("Administrator sifatida ishga tushirish") ni tanlang.
echo.
pause
