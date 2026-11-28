export function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  // Safari can start consuming the URL after the click handler returns.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
