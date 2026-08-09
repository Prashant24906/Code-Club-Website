$root = 'c:\Users\Prashant\OneDrive\Desktop\Code Club'

# All .ts and .tsx files excluding node_modules, .next, scripts
$files = Get-ChildItem -Path $root -Recurse -Include '*.ts','*.tsx' |
  Where-Object { $_.FullName -notmatch '\\node_modules\\' -and $_.FullName -notmatch '\\.next\\' -and $_.FullName -notmatch '\\scripts\\' }

# Map of old import -> new import (order: specific first)
$replacements = [ordered]@{
  # lib — specific before general
  '@/lib/auth-check'                = '@/lib/auth/auth-check'
  '@/lib/user-jwt'                  = '@/lib/auth/user-jwt'
  '@/lib/data-cache'                = '@/lib/cache/data-cache'
  '@/lib/uploadthing'               = '@/lib/upload/uploadthing'
  '@/lib/mongodb'                   = '@/lib/db/mongodb'
  '@/lib/mailer'                    = '@/lib/mail/mailer'
  '@/lib/jwt'                       = '@/lib/auth/jwt'
  '@/lib/auth"'                     = '@/lib/auth/auth"'
  "@/lib/auth'"                     = "@/lib/auth/auth'"
  '@/lib/types'                     = '@/types'

  # hooks duplicated in ui
  '@/components/ui/use-mobile'      = '@/hooks/use-mobile'
  '@/components/ui/use-toast'       = '@/hooks/use-toast'

  # layout components
  '@/components/navbar'             = '@/components/layout/navbar'
  '@/components/footer'             = '@/components/layout/footer'
  '@/components/page-hero'          = '@/components/layout/page-hero'
  '@/components/particle-background'= '@/components/layout/particle-background'

  # home components
  '@/components/hero'               = '@/components/home/hero'
  '@/components/Features'           = '@/components/home/features'
  '@/components/about'              = '@/components/home/about'
  '@/components/home-preview'       = '@/components/home/home-preview'

  # sections
  '@/components/members-skeleton'   = '@/components/sections/members-skeleton'
  '@/components/members'            = '@/components/sections/members'
  '@/components/events'             = '@/components/sections/events'
  '@/components/communities'        = '@/components/sections/communities'
  '@/components/contact'            = '@/components/sections/contact'
  '@/components/quiz'               = '@/components/sections/quiz'

  # admin
  '@/components/admin-navbar'       = '@/components/admin/admin-navbar'
  '@/components/image-cropper-dialog' = '@/components/admin/image-cropper-dialog'
  '@/components/admin"'             = '@/components/admin/admin"'
  "@/components/admin'"             = "@/components/admin/admin'"

  # shared
  '@/components/auth-modal'         = '@/components/shared/auth-modal'
  '@/components/AnimatedTitle'      = '@/components/shared/AnimatedTitle'
  '@/components/ElectricBorder'     = '@/components/shared/ElectricBorder'
  '@/components/LineSideBar'        = '@/components/shared/LineSideBar'
  '@/components/OptionWheel'        = '@/components/shared/OptionWheel'
  '@/components/theme-provider'     = '@/components/shared/theme-provider'

  # events sub-component
  '@/components/EventDetailsClient' = '@/components/events/EventDetailsClient'
}

$totalChanged = 0

foreach ($file in $files) {
  try { $content = (Get-Content -Path $file.FullName -Encoding UTF8) -join "`n" } catch { continue }
  if ([string]::IsNullOrEmpty($content)) { continue }
  $original = $content

  foreach ($key in $replacements.Keys) {
    $content = $content -replace [regex]::Escape($key), $replacements[$key]
  }

  if ($content -ne $original) {
    [System.IO.File]::WriteAllText($file.FullName, $content, [System.Text.Encoding]::UTF8)
    Write-Host "UPDATED: $($file.FullName.Replace($root, '.'))"
    $totalChanged++
  }
}

Write-Host ""
Write-Host "Done. $totalChanged file(s) updated."
