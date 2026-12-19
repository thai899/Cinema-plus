# ============================================================
#  Cinema Plus — One-Click Demo Launcher (Windows PowerShell)
#  Khởi động Redis, Neo4j, Spring Boot Backend (8081) & Vite Frontend (5173)
# ============================================================

Write-Host "=== CINEMA PLUS DEMO LAUNCHER ===" -ForegroundColor Yellow

foreach ($svc in @("MSSQLSERVER", "MongoDB")) {
# 1. Kiểm tra SQL Server & MongoDB Windows Services
    $s = Get-Service -Name $svc -ErrorAction SilentlyContinue
    if ($s -and $s.Status -ne "Running") {
        Write-Host "[*] Dang khoi dong service $svc..." -ForegroundColor Cyan
        Start-Service -Name $svc
    } else {
        Write-Host "[OK] Service $svc dang chay." -ForegroundColor Green
    }
}

# 2. Khởi động Redis (cổng 6379)
if (-not (Test-NetConnection -ComputerName localhost -Port 6379 -InformationLevel Quiet -WarningAction SilentlyContinue)) {
    Write-Host "[*] Dang khoi dong Redis (6379)..." -ForegroundColor Cyan
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "& 'D:\java\cinema-plus\cinema-plus\Redis\redis-server.exe' 'D:\java\cinema-plus\cinema-plus\Redis\redis.windows.conf'"
} else {
    Write-Host "[OK] Redis (6379) dang chay." -ForegroundColor Green
}

# 3. Khởi động Neo4j (cổng 7474 / 7687)
if (-not (Test-NetConnection -ComputerName localhost -Port 7687 -InformationLevel Quiet -WarningAction SilentlyContinue)) {
    Write-Host "[*] Dang khoi dong Neo4j (7474 / 7687)..." -ForegroundColor Cyan
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "& 'C:\Users\Admin\.Neo4jDesktop2\Cache\dbmss\neo4j-enterprise-2026.05.0\bin\neo4j.bat' console"
} else {
    Write-Host "[OK] Neo4j (7687) dang chay." -ForegroundColor Green
}

# 4. Đảm bảo có suất chiếu ngày hôm nay trong SQL Server
Write-Host "[*] Kiem tra suat chieu hom nay trong SQL Server..." -ForegroundColor Cyan
sqlcmd -S localhost -U sa -P 123 -d CinemaPlusDB -Q "IF NOT EXISTS (SELECT 1 FROM Showtimes WHERE CAST(start_time AS DATE) = CAST(GETDATE() AS DATE)) BEGIN INSERT INTO Showtimes (movie_id, room_id, start_time, end_time, base_price) VALUES (1, 1, DATEADD(HOUR, -1, GETDATE()), DATEADD(HOUR, 2, GETDATE()), 150000), (2, 2, DATEADD(HOUR, 1, GETDATE()), DATEADD(HOUR, 4, GETDATE()), 120000), (3, 4, DATEADD(HOUR, 3, GETDATE()), DATEADD(HOUR, 5, GETDATE()), 90000); END;"

# 5. Khởi động Backend Spring Boot (cổng 8081)
Write-Host "[*] Dang khoi dong Backend Spring Boot (8081)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "`$env:JPA_DDL_AUTO='update'; Set-Location 'D:\java\cinema-plus\cinema-plus\backend'; mvn spring-boot:run"

# 6. Khởi động Frontend React Vite (cổng 5173)
Write-Host "[*] Dang khoi dong Frontend React Vite (5173)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location 'D:\java\cinema-plus\cinema-plus\frontend'; npm run dev"

Write-Host ""
Write-Host "Hoan tat! Cho khoang 15-20 giay roi mo trinh duyet:" -ForegroundColor Green
Write-Host "  - Ung dung Cinema Plus : http://localhost:5173" -ForegroundColor White
Write-Host "  - Backend API          : http://localhost:8081/api/movies" -ForegroundColor White
Write-Host "  - Neo4j Browser        : http://localhost:7474 (neo4j / cinemaPlus123)" -ForegroundColor White

