$ErrorActionPreference = 'Stop'
$start = [Diagnostics.ProcessStartInfo]::new($env:DSH_NODE_EXECUTABLE)
$start.UseShellExecute = $false
$start.Environment['ELECTRON_RUN_AS_NODE'] = '1'
$start.RedirectStandardOutput = $true
$start.RedirectStandardError = $true
$start.ArgumentList.Add((Join-Path $PSScriptRoot 'desktop-smoke.mjs'))
$proc = [Diagnostics.Process]::Start($start)
$errors = $proc.StandardError.ReadToEndAsync()
$proc.StandardOutput.ReadToEnd()
$proc.WaitForExit()
$errors.Result
exit $proc.ExitCode
