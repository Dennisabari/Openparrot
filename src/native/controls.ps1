$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
Add-Type 'using System; using System.Runtime.InteropServices; public class ActiveWindow { [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow(); }'
$a = $env:OPENPARROT_REQUEST | ConvertFrom-Json
$handle = [ActiveWindow]::GetForegroundWindow()
$window = [Windows.Automation.AutomationElement]::FromHandle($handle)
$owner = Get-Process -Id $window.Current.ProcessId
$context = @{pid=$owner.Id; app=$owner.ProcessName; window=$window.Current.Name}
$walker = [Windows.Automation.TreeWalker]::ControlViewWalker
$queue = [Collections.ArrayList]::new()
[void]$queue.Add($window)
$controls = @()
for ($i=0; $i -lt $queue.Count; $i++) {
    $node = $queue[$i]
    $info = $node.Current
    if ($info.IsPassword) { continue }
    if (!$info.IsOffscreen -and $info.Name -and $info.Name.Length -le 256) {
        $item = @{index=$i; role=$info.ControlType.ProgrammaticName; label=$info.Name}
        $controls += $item
        if ($a.op -eq 'control' -and $a.target.index -eq $i) {
            $live = $context + $item
            foreach ($key in $live.Keys) {
                if ($live[$key] -cne $a.target.$key) { throw 'Control changed' }
            }
            if (!$info.IsEnabled -or [ActiveWindow]::GetForegroundWindow() -ne $handle -or $window.Current.Name -cne $context.window) { throw 'Focus changed or control disabled' }
            if ($a.method -eq 'focus') { $node.SetFocus() }
            else { $node.GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke() }
            @{dispatched=$a.method; target=$live} | ConvertTo-Json -Compress
            exit
        }
    }
    if ($queue.Count -lt 150) {
        $child = $walker.GetFirstChild($node)
        while ($child -and $queue.Count -lt 150) {
            [void]$queue.Add($child)
            $child = $walker.GetNextSibling($child)
        }
    }
}
if ($a.op -eq 'control') { throw 'Control unavailable. Inspect again.' }
@{context=$context; controls=$controls; limited=($queue.Count -ge 150)} | ConvertTo-Json -Depth 5 -Compress
