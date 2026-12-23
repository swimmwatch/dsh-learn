function selectRepairBlockIds(reviews, allowedIds) {
  const allowed = new Set(allowedIds)
  const selected = new Set()
  const diagnostics = []
  for (const review of reviews) {
    if (review?.ready === true) continue
    const scope = Array.isArray(review?.scope) && review.scope.length
      ? review.scope.filter(id => allowed.has(id))
      : allowedIds
    const requested = Array.isArray(review?.fixBlocks) ? review.fixBlocks : []
    const valid = requested.length > 0 && requested.every(id => allowed.has(id) && scope.includes(id))
    const repairIds = valid ? requested : scope
    if (!valid) diagnostics.push('Failed or malformed review: repair the entire assigned scope')
    if (!repairIds.length) throw new Error('Failed review has no known repair scope')
    for (const id of repairIds) selected.add(id)
  }
  return { ids: allowedIds.filter(id => selected.has(id)), diagnostics }
}
module.exports = { selectRepairBlockIds }
