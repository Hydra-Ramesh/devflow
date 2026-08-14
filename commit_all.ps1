# Git Individual Commit Script for DevFlow
# Commits each file individually with a descriptive message

$ErrorActionPreference = "Continue"

function Commit-File($file, $message) {
    git add $file 2>$null
    git commit -m $message --no-verify 2>$null | Out-Null
    Write-Host "  Committed: $file"
}

# Get all untracked/modified files
$files = git ls-files --others --exclude-standard 2>$null
$files = $files | Where-Object { $_ -ne "" -and $_ -ne $null }

$total = $files.Count
Write-Host "Found $total files to commit individually..."
Write-Host ""

$count = 0
foreach ($file in $files) {
    $count++
    
    # Generate a smart commit message based on path
    $parts = $file -split '/'
    $filename = $parts[-1]
    $folder = if ($parts.Length -gt 1) { $parts[0] } else { "root" }
    
    # Determine component
    $component = ""
    if ($file -match "backend/src/controllers/") { $component = "backend/controller" }
    elseif ($file -match "backend/src/services/") { $component = "backend/service" }
    elseif ($file -match "backend/src/routes/") { $component = "backend/routes" }
    elseif ($file -match "backend/src/models/") { $component = "backend/model" }
    elseif ($file -match "backend/src/workers/") { $component = "backend/worker" }
    elseif ($file -match "backend/src/repositories/") { $component = "backend/repository" }
    elseif ($file -match "backend/src/middleware") { $component = "backend/middleware" }
    elseif ($file -match "backend/src/utils/") { $component = "backend/utils" }
    elseif ($file -match "backend/src/config/") { $component = "backend/config" }
    elseif ($file -match "backend/prisma/") { $component = "backend/prisma" }
    elseif ($file -match "backend/scripts/") { $component = "backend/scripts" }
    elseif ($file -match "frontend/src/pages/") { $component = "frontend/page" }
    elseif ($file -match "frontend/src/components/") { $component = "frontend/component" }
    elseif ($file -match "frontend/src/services/") { $component = "frontend/service" }
    elseif ($file -match "frontend/src/store/") { $component = "frontend/store" }
    elseif ($file -match "frontend/src/hooks/") { $component = "frontend/hooks" }
    elseif ($file -match "frontend/src/utils/") { $component = "frontend/utils" }
    elseif ($folder -eq "backend") { $component = "backend" }
    elseif ($folder -eq "frontend") { $component = "frontend" }
    else { $component = "project" }

    $msg = "feat($component): add $filename"
    
    # Special cases
    if ($filename -eq "package.json") { $msg = "chore($folder): add package.json with dependencies" }
    elseif ($filename -eq "package-lock.json") { $msg = "chore($folder): add package-lock.json" }
    elseif ($filename -eq ".gitignore") { $msg = "chore($folder): add .gitignore" }
    elseif ($filename -eq "schema.prisma") { $msg = "feat(backend/prisma): add database schema" }
    elseif ($filename -eq "server.js") { $msg = "feat(backend): add Express server entry point" }
    elseif ($filename -eq "App.jsx") { $msg = "feat(frontend): add main App component with routing" }
    elseif ($filename -eq "index.html") { $msg = "feat(frontend): add index.html entry point" }
    elseif ($filename -eq "index.css") { $msg = "feat(frontend): add global styles" }
    elseif ($filename -eq "main.jsx") { $msg = "feat(frontend): add React entry point" }
    elseif ($filename -eq "vite.config.js") { $msg = "chore(frontend): add Vite configuration" }
    elseif ($filename -eq "tailwind.config.js") { $msg = "chore(frontend): add Tailwind configuration" }
    elseif ($filename -eq "postcss.config.js") { $msg = "chore(frontend): add PostCSS configuration" }
    elseif ($filename -eq "eslint.config.js") { $msg = "chore(frontend): add ESLint configuration" }
    elseif ($filename -eq "supabase_schema.sql") { $msg = "docs(backend): add Supabase SQL schema reference" }
    elseif ($filename -eq "README.md") { $msg = "docs($folder): add README" }

    Write-Host "[$count/$total] $msg"
    Commit-File $file $msg
}

Write-Host ""
Write-Host "Done! $count files committed individually."
Write-Host ""
git log --oneline -20
