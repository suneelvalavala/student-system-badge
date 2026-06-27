# Smart Xerox Service - Spring Boot Launcher Script
# This script handles downloading Maven locally, compiling the project, and launching the server.

$ErrorActionPreference = "Stop"

# Define directories
$mavenDir = Join-Path $PSScriptRoot "maven"
$mavenZip = Join-Path $PSScriptRoot "maven.zip"
$mvnBinary = Join-Path $mavenDir "apache-maven-3.9.6\bin\mvn.cmd"

# Check Java availability
Write-Host "Checking Java environment..." -ForegroundColor Cyan
$javaCheck = Get-Command java -ErrorAction SilentlyContinue
if ($null -eq $javaCheck) {
    Write-Host "Error: Java was not found in your system PATH. Please install Java 17+." -ForegroundColor Red
    Exit 1
} else {
    Write-Host "Java is available." -ForegroundColor Green
}

# Download Maven if not present
if (-not (Test-Path $mvnBinary)) {
    Write-Host "Maven not found locally. Downloading Apache Maven 3.9.6..." -ForegroundColor Cyan
    
    # Download zip file
    $url = "https://archive.apache.org/dist/maven/maven-3/3.9.6/binaries/apache-maven-3.9.6-bin.zip"
    Invoke-WebRequest -Uri $url -OutFile $mavenZip
    
    Write-Host "Extracting Maven..." -ForegroundColor Cyan
    if (-not (Test-Path $mavenDir)) {
        New-Item -ItemType Directory -Path $mavenDir | Out-Null
    }
    
    Expand-Archive -Path $mavenZip -DestinationPath $mavenDir -Force
    Remove-Item $mavenZip -ErrorAction SilentlyContinue
    Write-Host "Maven setup completed successfully!" -ForegroundColor Green
} else {
    Write-Host "Local Maven distribution found at: $mavenDir" -ForegroundColor Green
}

# Run maven compilation & start Spring Boot
Write-Host "Compiling and starting Spring Boot server..." -ForegroundColor Cyan
& $mvnBinary spring-boot:run
