$root = 'c:\Users\Prashant\OneDrive\Desktop\Code Club'

# ── Phase 1: Create new directories ───────────────────────────────────────
$dirs = @(
  'components\layout',
  'components\home',
  'components\sections',
  'components\admin',
  'components\shared',
  'components\events',
  'lib\db',
  'lib\auth',
  'lib\mail',
  'lib\cache',
  'lib\upload'
)
foreach ($d in $dirs) { New-Item -ItemType Directory -Path "$root\$d" -Force | Out-Null }
Write-Host 'Directories created.'

# ── Phase 2: Move files ────────────────────────────────────────────────────
$moves = @(
  # layout
  @('components\navbar.tsx',              'components\layout\navbar.tsx'),
  @('components\footer.tsx',              'components\layout\footer.tsx'),
  @('components\page-hero.tsx',           'components\layout\page-hero.tsx'),
  @('components\particle-background.tsx', 'components\layout\particle-background.tsx'),
  # home
  @('components\hero.tsx',                'components\home\hero.tsx'),
  @('components\Features.tsx',            'components\home\features.tsx'),
  @('components\about.tsx',               'components\home\about.tsx'),
  @('components\home-preview.tsx',        'components\home\home-preview.tsx'),
  # sections
  @('components\members.tsx',             'components\sections\members.tsx'),
  @('components\members-skeleton.tsx',    'components\sections\members-skeleton.tsx'),
  @('components\events.tsx',              'components\sections\events.tsx'),
  @('components\communities.tsx',         'components\sections\communities.tsx'),
  @('components\contact.tsx',             'components\sections\contact.tsx'),
  @('components\quiz.tsx',                'components\sections\quiz.tsx'),
  # admin
  @('components\admin.tsx',               'components\admin\admin.tsx'),
  @('components\admin-navbar.tsx',        'components\admin\admin-navbar.tsx'),
  @('components\image-cropper-dialog.tsx','components\admin\image-cropper-dialog.tsx'),
  # shared
  @('components\auth-modal.tsx',          'components\shared\auth-modal.tsx'),
  @('components\AnimatedTitle.tsx',       'components\shared\AnimatedTitle.tsx'),
  @('components\ElectricBorder.tsx',      'components\shared\ElectricBorder.tsx'),
  @('components\LineSideBar.tsx',         'components\shared\LineSideBar.tsx'),
  @('components\OptionWheel.tsx',         'components\shared\OptionWheel.tsx'),
  @('components\theme-provider.tsx',      'components\shared\theme-provider.tsx'),
  # events sub-component
  @('components\EventDetailsClient.tsx',  'components\events\EventDetailsClient.tsx'),
  # lib
  @('lib\mongodb.ts',     'lib\db\mongodb.ts'),
  @('lib\auth.ts',        'lib\auth\auth.ts'),
  @('lib\auth-check.ts',  'lib\auth\auth-check.ts'),
  @('lib\jwt.ts',         'lib\auth\jwt.ts'),
  @('lib\user-jwt.ts',    'lib\auth\user-jwt.ts'),
  @('lib\mailer.ts',      'lib\mail\mailer.ts'),
  @('lib\data-cache.tsx', 'lib\cache\data-cache.tsx'),
  @('lib\uploadthing.ts', 'lib\upload\uploadthing.ts'),
  @('lib\types.ts',       'types\index.ts')
)

foreach ($m in $moves) {
  $from = "$root\$($m[0])"
  $to   = "$root\$($m[1])"
  if (Test-Path $from) {
    Move-Item -Path $from -Destination $to -Force
    Write-Host "MOVED: $($m[0]) -> $($m[1])"
  } else {
    Write-Host "SKIP (not found): $($m[0])"
  }
}
Write-Host 'File moves done.'
