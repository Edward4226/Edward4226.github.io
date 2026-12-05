export function activeHeadingIndex(tops, threshold, reachedEnd) {
  if (!tops.length) return -1
  if (reachedEnd) return tops.length - 1
  let active = 0
  for (let index = 0; index < tops.length; index++) {
    if (tops[index] <= threshold) active = index
  }
  return active
}
