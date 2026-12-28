$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
public static class ParrotPointer {
    [DllImport("user32.dll")] public static extern bool SetProcessDPIAware();
    [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
    [DllImport("user32.dll")] public static extern void mouse_event(uint flags, uint dx, uint dy, uint data, UIntPtr extra);
}
'@
[void][ParrotPointer]::SetProcessDPIAware()
$action = ConvertFrom-Json -InputObject $env:PARROT_INPUT
switch ($action.op) {
    'shortcut' {
        $shortcuts = @{ find='f'; save='s'; undo='z'; bold='b'; italic='i'; newTab='t'; addressBar='l'; selectAll='a'; zoomIn='='; zoomOut='-' }
        [System.Windows.Forms.SendKeys]::SendWait('^' + $shortcuts[$action.name])
    }
    'screen' {
        $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
        $image = New-Object System.Drawing.Bitmap($bounds.Width, $bounds.Height)
        try {
            $graphics = [System.Drawing.Graphics]::FromImage($image)
            try {
                $graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
                $image.Save($action.path, [System.Drawing.Imaging.ImageFormat]::Png)
            } finally { $graphics.Dispose() }
        } finally { $image.Dispose() }
    }
    'point' {
        $bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
        if (!$bounds.Contains([int]$action.x, [int]$action.y)) { throw 'Outside primary screen' }
        if (![ParrotPointer]::SetCursorPos($action.x, $action.y)) { throw 'Pointer unavailable' }
        [ParrotPointer]::mouse_event(2, 0, 0, 0, [UIntPtr]::Zero)
        [ParrotPointer]::mouse_event(4, 0, 0, 0, [UIntPtr]::Zero)
    }
    'type' {
        # Protect literal text from SendKeys modifier and shortcut syntax.
        $literal = foreach ($char in $action.value.ToCharArray()) {
            if ('+^%~(){}[]'.Contains([string]$char)) { '{' + $char + '}' }
            else { [string]$char }
        }
        [System.Windows.Forms.SendKeys]::SendWait(($literal -join ''))
    }
    'key' {
        $keys = @{ Enter='ENTER'; Escape='ESC'; Tab='TAB'; Backspace='BACKSPACE'; Down='DOWN'; Up='UP'; Left='LEFT'; Right='RIGHT'; Home='HOME'; End='END'; Space='SPACE' }
        if ($action.key -eq 'Space') { [System.Windows.Forms.SendKeys]::SendWait(' '); break }
        [System.Windows.Forms.SendKeys]::SendWait('{' + $keys[$action.key] + '}')
    }
    default { throw 'Unknown desktop operation' }
}
