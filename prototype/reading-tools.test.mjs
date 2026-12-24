import test from 'node:test';
import assert from 'node:assert/strict';
import { searchEntries, escapeText } from './dist/reading-tools.mjs';
const entries=[{title:'Agent 边界',parent:'技术文章',text:'工具与权限',href:'#/article/agent/section-1'},{title:'一个开始',parent:'示例书籍',text:'Agent 工具',href:'#/book/independent-site/chapter1/section-1'}];
test('search normalizes case, requires all terms and preserves exact section destinations',()=>{
 assert.equal(searchEntries(entries,' AGENT   工具 ').length,2);
 assert.equal(searchEntries(entries,'agent 权限')[0].href,entries[0].href);
 assert.equal(searchEntries(entries,'不存在').length,0);
 assert.equal(searchEntries(entries,' ').length,0);
});
test('titles rank above body matches and result count stays bounded',()=>{
 assert.equal(searchEntries([...entries].reverse(),'agent')[0].title,'Agent 边界');
 assert.equal(searchEntries(Array.from({length:30},()=>entries[0]),'agent').length,12);
});
test('rendered visitor text cannot become markup',()=>{
 assert.equal(escapeText('<img onerror="x">&'), '&lt;img onerror=&quot;x&quot;&gt;&amp;');
});
