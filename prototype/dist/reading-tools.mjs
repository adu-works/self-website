/** Reading prototype: summaries, local search, section-scoped question demonstration.
 * Called after personal.js renders; cleanup before route replacement removes all observers/listeners/dialogs.
 * Only fixed public demo entries are indexed. No model, storage, network or real publishing.
 * Follow along: learn/P02.md and learn/typescript.md section 20.
 */
export const escapeText = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/** Pure keyword filter: all terms required, title hits first, at most 12 results. Never mutates entries. */
export function searchEntries(entries, query) {
 const terms=String(query).trim().toLowerCase().split(/\s+/).filter(Boolean);
 if(!terms.length)return [];
 return entries.map((entry,index)=>({entry,index,score:terms.reduce((sum,t)=>sum+(entry.title.toLowerCase().includes(t)?3:0),0)}))
  .filter(({entry})=>terms.every(t=>`${entry.title} ${entry.parent} ${entry.text}`.toLowerCase().includes(t)))
  .sort((a,b)=>b.score-a.score||a.index-b.index).slice(0,12).map(x=>x.entry);
}
export function readingIntro(article, parts) {
 if(!['small','agent'].includes(article.id))return '';
 const takeaways=article.id==='agent'?['分清模型判断与程序执行。','一次确认，对应一次具体变更。','失败后先核实结果，再决定重试。']:['从一个具体问题开始。','用最小结果验证真实价值。','给项目留下持续维护的余地。'];
 return `<section class="reading-brief" aria-label="这篇的要点"><span class="eyebrow">BEFORE YOU READ / 示例要点</span><h2>先记住这三件事。</h2><ol>${takeaways.map((x,i)=>`<li><a href="#/article/${article.id}/section-${i+1}" data-section="section-${i+1}"><span>0${i+1}</span>${x}<b aria-hidden="true">↘</b></a></li>`).join('')}</ol><p>读完后，试着用自己的项目回答这些问题。</p></section>`;
}
export function readingExercise(id) {
 if(!['small','agent'].includes(id))return '';
 const question=id==='agent'?'如果让 Agent 帮你发布文章，哪些步骤可以建议，哪一步必须由你确认？':'把你想做的项目缩成一周可完成的一步：谁会用、解决什么问题、怎样知道有用？';
 const answer=id==='agent'?'整理材料和生成草稿可以由 Agent 提案；发布前展示具体差异，由本人确认。权限检查与发布事务由程序执行，不能因为模型说“已确认”就放行。':'示例：先为一种明确读者发布一篇能解决具体问题的文章，通过读者反馈检查是否有用，再决定下一步。这里练习的是缩小范围，不是承诺一周完成整个网站。';
 return `<section class="reading-exercise"><span class="eyebrow">TRY IT / 自己试试</span><h2>把理解，变成一个动作。</h2><p>${question}</p><details><summary>展开参考思路</summary><p>${answer}</p><small>示例解答，不保存答案、不评分。</small></details></section>`;
}
/** Mount local interactions after HTML exists. entries and go are supplied by the trusted prototype router. */
export function mountReading(root, {entries,go}) {
 const events=new AbortController(), options={signal:events.signal};
 const dialog=document.createElement('dialog');dialog.className='reading-dialog';dialog.setAttribute('aria-labelledby','reading-dialog-title');document.body.append(dialog);
 let opener=null, scope=null;
 function close(){dialog.close();opener?.isConnected&&opener.focus({preventScroll:true});}
 function open(content, trigger){opener=trigger;dialog.innerHTML=`<div class="reading-dialog-top"><span class="eyebrow">个人空间 / 阅读工具</span><button type="button" data-reader-close aria-label="关闭">×</button></div>${content}`;dialog.showModal();}
 function openSearch(trigger){scope=null;open(`<h2 id="reading-dialog-title">找一段值得读的内容。</h2><label class="search-label" for="reader-search">搜索公开示例文章与书籍章节</label><input id="reader-search" type="search" maxlength="120" placeholder="试试：Agent、网站、表达" autocomplete="off"><div class="search-status" role="status">输入关键词开始搜索</div><div class="reader-results"></div><p class="reader-footnote">本地示例检索 · 不含商品、草稿或后台数据 · 最多显示12项</p>`,trigger);dialog.querySelector('input').focus();}
 function updateResults(){const q=dialog.querySelector('input').value, found=searchEntries(entries,q);dialog.querySelector('.search-status').textContent=!q.trim()?'输入关键词开始搜索':found.length?`${found.length} 条示例结果`:'没有找到相关内容，试试更短的关键词。';dialog.querySelector('.reader-results').innerHTML=found.map(x=>`<a href="${escapeText(x.href)}" data-reader-result><small>${escapeText(x.type)} · ${escapeText(x.parent)}</small><strong>${escapeText(x.title)} <span>↗</span></strong><p>${escapeText(x.text.slice(0,90))}</p></a>`).join('');}
 function ask(entry,trigger){scope=entry;open(`<h2 id="reading-dialog-title">问这一节</h2><div class="question-scope"><small>当前范围 · ${escapeText(entry.parent)}</small><strong>${escapeText(entry.title)}</strong></div><p class="reader-footnote">仅演示章节范围与原文引用。不会调用模型，也不会自动发送问题。</p><form id="section-question"><label for="section-question-input">你的问题</label><textarea id="section-question-input" required maxlength="500" placeholder="哪一点还没理解？"></textarea><button class="button" type="submit">查看演示回答</button></form><div class="section-answer" role="status"></div>`,trigger);dialog.querySelector('textarea').focus();}
 // The same button is attached to each actual section; no fabricated section destinations.
 const sections=[...root.querySelectorAll('.reading-body>section[id],.book-body>section[id]')];
 for(const section of sections){const heading=section.querySelector('h2');if(!heading)continue;const entry=entries.find(x=>x.href===location.hash.split('/').slice(0,location.hash.startsWith('#/book/')?4:3).join('/')+'/'+section.id);if(!entry)continue;const button=document.createElement('button');button.className='section-ask';button.type='button';button.textContent='问这一节 ↗';button.setAttribute('aria-label',`问这一节：${entry.title}`);button.addEventListener('click',()=>ask(entry,button),options);heading.after(button);}
 // Article mobile TOC uses the same links; the book reader already has two named directories.
 const toc=root.querySelector('.detail-grid>.toc');
 if(toc){const mobile=document.createElement('details');mobile.className='reader-mobile-toc';mobile.innerHTML='<summary>本篇目录</summary>'+[...toc.querySelectorAll(':scope>a[data-section]')].map(a=>a.outerHTML).join('');root.querySelector('.reading-body').prepend(mobile);}
 const tocLinks=[...root.querySelectorAll('.toc a[data-section],.reader-mobile-toc a[data-section],.book-toc a[data-section],.mobile-chapter-toc a[data-section]')];
 let frame=0;
 function highlight(){frame=0;const current=sections.filter(section=>section.getBoundingClientRect().top<=Math.min(160,innerHeight*.25)).at(-1)||sections[0];for(const link of tocLinks){if(current&&link.dataset.section===current.id)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');}}
 function schedule(){if(!frame)frame=requestAnimationFrame(highlight);}
 window.addEventListener('scroll',schedule,{...options,passive:true});window.addEventListener('resize',schedule,options);highlight();
 document.addEventListener('click',event=>{if(event.target.closest('[data-reader-search]'))openSearch(event.target.closest('[data-reader-search]'));},options);
 document.addEventListener('keydown',event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){event.preventDefault();openSearch(document.activeElement);}},options);
 dialog.addEventListener('keydown',event=>{if(!['ArrowDown','ArrowUp'].includes(event.key)||!dialog.querySelector('#reader-search'))return;const links=[...dialog.querySelectorAll('[data-reader-result]')];if(!links.length)return;event.preventDefault();const index=links.indexOf(document.activeElement);links[Math.max(0,Math.min(links.length-1,index+(event.key==='ArrowDown'?1:-1)))].focus();},options);
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();},options);
 dialog.addEventListener('input',event=>{if(event.target.id==='reader-search')updateResults();},options);
 dialog.addEventListener('click',event=>{if(event.target.closest('[data-reader-close]'))close();const result=event.target.closest('[data-reader-result]');if(result){event.preventDefault();event.stopPropagation();const route=result.hash.slice(2);close();go(route);}if(event.target.closest('[data-return-section]')){close();document.getElementById(scope?.id)?.scrollIntoView({behavior:'instant'});}},options);
 dialog.addEventListener('submit',event=>{if(event.target.id!=='section-question')return;event.preventDefault();const question=dialog.querySelector('textarea').value.trim();if(!question)return;dialog.querySelector('.section-answer').innerHTML=`<span class="eyebrow">固定演示 · 非模型生成</span><p>原文中可供核对的内容：</p><blockquote>${escapeText(scope.text)}</blockquote><p>当前仅展示本节固定引用，不会根据你的问题生成答案。</p><button type="button" class="text-link" data-return-section>回到本节原文 ↗</button>`;},options);
 return()=>{events.abort();cancelAnimationFrame(frame);dialog.close();dialog.remove();};
}
