# Sequence Processor: 0 2 6 5 2 6 5 2
$sequence = @(0, 2, 6, 5, 2, 6, 5, 2)

# Convert to hex array
$hexArray = $sequence | ForEach-Object { "0x{0:X2}" -f $_ }

# Output formats
Write-Output "C Array:"
Write-Output "unsigned char seq[] = { $($hexArray -join ', ') };"

Write-Output "`nASM:"
Write-Output "seq: db $($hexArray -join ', ')"

Write-Output "`nC++:"
Write-Output "std::vector<uint8_t> seq = { $($hexArray -join ', ') };"

Write-Output "`nJava:"
Write-Output "byte[] seq = { $($sequence | ForEach-Object { "(byte)$_" }) -join ', ' };"