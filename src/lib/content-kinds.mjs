export function kindLabel(kind, lang = 'zh') {
  return (lang === 'zh' ? {essay:'文章',note:'文章',signal:'随想',project:'项目',topic:'专题',idea:'选题'} : {essay:'Article',note:'Article',signal:'Thought',project:'Project',topic:'Topic',idea:'Idea'})[kind] ?? kind
}

export function inFeed(kind, scope = 'all') {
  return scope === 'all' || (scope === 'articles' ? kind !== 'signal' : scope === 'thoughts' && kind === 'signal')
}

export function selectFeatured(posts) {
  const writing = posts.filter(post => post.data.kind !== 'signal' && !post.data.draft)
  return writing.find(post => post.data.featured) ?? writing[0]
}
