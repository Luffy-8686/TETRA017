$session = Invoke-RestMethod -Uri "http://localhost:5000/api/upload/session" -Method POST
Write-Host "Session ID: $($session.session_id)"

$sid = $session.session_id

$result = curl.exe -s -F "ledger=@demo_data/purchase_ledger.csv" "http://localhost:5000/api/upload/ledger?session_id=$sid"
Write-Host "Ledger upload result: $result"

$result2 = curl.exe -s -F "vendors=@demo_data/vendor_master.csv" "http://localhost:5000/api/upload/vendors?session_id=$sid"
Write-Host "Vendor upload result: $result2"
