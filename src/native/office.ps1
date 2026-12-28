# Only create new, visible drafts. Never open existing files or save, send or publish.
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.UTF8Encoding]::new($false)
$task = ($env:OPENPARROT_REQUEST | ConvertFrom-Json).task
switch ($task.kind) {
    'budget' {
        $excel = New-Object -ComObject Excel.Application
        $excel.Visible = $true
        $book = $excel.Workbooks.Add()
        $sheet = $book.Worksheets.Item(1)
        $sheet.Name = 'Budget'
        $headers = @('Item','Planned','Actual','Over budget')
        for ($col=1; $col -le 4; $col++) { $sheet.Cells.Item(1,$col).Value2 = $headers[$col-1] }
        $sheet.Range('A1:D1').Font.Bold = $true
        $i = 2
        foreach ($row in $task.rows) {
            $cell = $sheet.Cells.Item($i,1)
            $cell.NumberFormat = '@'
            $cell.Value2 = [string]$row.item
            if ($cell.HasFormula) { throw 'Expected a literal label' }
            $sheet.Cells.Item($i,2).Value2 = [double]$row.planned
            $sheet.Cells.Item($i,3).Value2 = [double]$row.actual
            $sheet.Cells.Item($i,4).Formula = "=C$i-B$i"
            $i++
        }
        $last = $i-1
        $sheet.Cells.Item($i,1).Value2 = 'Totals'
        foreach ($letter in 'B','C','D') {
            $sheet.Range("$letter$i").Formula = "=SUM($($letter)2:$letter$last)"
        }
        $sheet.Range("A$i:D$i").Font.Bold = $true
        $sheet.Range("B2:D$i").NumberFormat = '#,##0.00;[Red](#,##0.00)'
        [void]$sheet.Range("A1:D$i").Columns.AutoFit()
        [void]$sheet.Calculate()
        $chart = $sheet.ChartObjects().Add(400,10,480,260).Chart
        $chart.ChartType = 51
        [void]$chart.SetSourceData($sheet.Range("A1:C$last"),2)
        $chart.HasTitle = $true
        $chart.ChartTitle.Text = 'Planned vs actual'
        $result = @{workbook=$book.Name; planned=$sheet.Range("B$i").Value2; actual=$sheet.Range("C$i").Value2; variance=$sheet.Range("D$i").Value2; charts=$sheet.ChartObjects().Count}
    }
    'report' {
        $word = New-Object -ComObject Word.Application
        $word.Visible = $true
        $doc = $word.Documents.Add()
        function Add-Paragraph($text, $style) {
            $end = $doc.Content.End - 1
            $range = $doc.Range($end,$end)
            $range.Text = $text + [char]13
            $range.Paragraphs.Item(1).Range.Style = $doc.Styles.Item($style)
        }
        Add-Paragraph $task.title (-63)
        foreach ($part in $task.sections) {
            Add-Paragraph $part.heading (-2)
            Add-Paragraph $part.body (-1)
        }
        if (!$doc.Content.Text.Contains($task.sections[-1].body)) { throw 'Report incomplete' }
        $result = @{document=$doc.Name; paragraphs=$doc.Paragraphs.Count; words=$doc.Words.Count}
    }
    'deck' {
        $ppt = New-Object -ComObject PowerPoint.Application
        $ppt.Visible = -1
        $deck = $ppt.Presentations.Add()
        foreach ($item in $task.slides) {
            $slide = $deck.Slides.Add($deck.Slides.Count+1,2)
            $slide.Shapes.Title.TextFrame.TextRange.Text = $item.title
            $slide.Shapes.Placeholders.Item(2).TextFrame.TextRange.Text = $item.body
            if ($slide.Shapes.Title.TextFrame.TextRange.Text -cne $item.title) { throw 'Title mismatch' }
        }
        $result = @{presentation=$deck.Name; slides=$deck.Slides.Count}
    }
    default { throw 'Unknown Office task' }
}
$result | ConvertTo-Json -Compress
