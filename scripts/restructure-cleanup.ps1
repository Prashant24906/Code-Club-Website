$root = 'c:\Users\Prashant\OneDrive\Desktop\Code Club'

# Delete duplicate / unused files
$toDelete = @(
  'lib\mongodb.js',
  'components\ui\Border-glow.tsx',
  'components\ui\use-mobile.tsx',
  'components\ui\use-toast.ts',
  'app\login'
)

foreach ($p in $toDelete) {
  $full = "$root\$p"
  if (Test-Path $full) {
    Remove-Item -Path $full -Recurse -Force
    Write-Host "DELETED: $p"
  } else {
    Write-Host "SKIP (not found): $p"
  }
}
Write-Host 'Cleanup done.'
