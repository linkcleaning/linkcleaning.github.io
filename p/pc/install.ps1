# 이케이클린 블로그: 승인 글 발행 + 평일 매일 (대표님 11/25) — 비서실이 PC 연결 때 한 번 실행
$ErrorActionPreference = 'Stop'
$dir = 'C:\Users\han08\ek-blog'
Copy-Item (Join-Path $dir 'prompt.md') (Join-Path $dir 'prompt-임시저장판.md') -Force
Invoke-WebRequest 'https://linkcleaning.github.io/p/pc/ek-prompt.md' -OutFile (Join-Path $dir 'prompt.md') -UseBasicParsing
$t = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday,Tuesday,Wednesday,Thursday,Friday -At 15:40
Set-ScheduledTask -TaskName '이케이클린블로그_임시저장' -Trigger $t | Out-Null
$s = (Get-ScheduledTask -TaskName '이케이클린블로그_임시저장').Settings
$s.StartWhenAvailable = $true
Set-ScheduledTask -TaskName '이케이클린블로그_임시저장' -Settings $s | Out-Null
$s2 = (Get-ScheduledTask -TaskName '살림블로그_자동예약').Settings
$s2.StartWhenAvailable = $true
Set-ScheduledTask -TaskName '살림블로그_자동예약' -Settings $s2 | Out-Null
Add-Content (Join-Path $dir 'log.txt') "`r`n===== $(Get-Date -Format 'yyyy-MM-dd HH:mm') · 설정 변경: 승인 글 발행 + 평일 매일 + 켜지면 밀린 것 실행 =====" -Encoding UTF8
'완료'
