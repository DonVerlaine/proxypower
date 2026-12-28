try {
  & 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\app_gui2.ps1'
} catch {
  $_.Exception.Message | Out-File 'C:\Users\Don Verlaine\Documents\proxypower\sidecar\gui_error.txt' -Encoding ascii
}
