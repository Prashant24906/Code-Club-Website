$path = 'c:\Users\Prashant\OneDrive\Desktop\Code Club\app\api\events\[id]\register\route.ts'
$content = [System.IO.File]::ReadAllText($path)
$content = $content -replace [regex]::Escape('@/lib/mongodb'), '@/lib/db/mongodb'
[System.IO.File]::WriteAllText($path, $content, [System.Text.Encoding]::UTF8)
Write-Host "Fixed: $path"
