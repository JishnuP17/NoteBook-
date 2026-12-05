import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Route,Routes,useLocation,useNavigate,useParams} from 'react-router-dom';
import {ArrowLeft,BookOpen,CalendarDays,Check,ChevronLeft,ChevronRight,Files,FolderOpen,Plus,Search,Sun,Moon,Trash2,X} from 'lucide-react';
import {Sidebar} from './components/Sidebar';
import {NotebookCard} from './components/NotebookCard';
import {Editor} from './components/Editor';
import {api} from './api';
import type {Notebook,Page} from './types';

const localToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const shortDate=(value:string)=>new Date(`${value}T12:00:00`).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});

function Workspace(){
 const nav=useNavigate(),loc=useLocation(),{notebookId:rawNotebookId,pageId:rawPageId}=useParams();
 const notebookId=Number(rawNotebookId)||null,pageId=Number(rawPageId)||null;
 const [notebooks,setNotebooks]=useState<Notebook[]>([]),[pages,setPages]=useState<Page[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const [globalSearch,setGlobalSearch]=useState(false),[query,setQuery]=useState(''),[pageQuery,setPageQuery]=useState('');
 const [dialog,setDialog]=useState<'create'|'edit'|null>(null),[target,setTarget]=useState<Notebook|null>(null),[name,setName]=useState(''),[description,setDescription]=useState(''),[color,setColor]=useState('#71866b');
 const [pageTitle,setPageTitle]=useState(''),[pageDate,setPageDate]=useState(localToday()),[content,setContent]=useState(''),[saveStatus,setSaveStatus]=useState('Saved'),[dark,setDark]=useState(false);
 const saveTimer=useRef<number>();
 const active=notebooks.find(n=>n.id===notebookId)||null;
 const current=pages.find(p=>p.id===pageId)||null;

 const reloadNotebooks=useCallback(async()=>{try{setError('');setNotebooks(await api.notebooks())}catch(e){setError(e instanceof Error?e.message:'Could not connect to the backend')}finally{setLoading(false)}},[]);
 useEffect(()=>{reloadNotebooks()},[reloadNotebooks]);
 useEffect(()=>{setPageQuery('');if(notebookId){api.pages(notebookId).then(setPages).catch(e=>setError(e.message))}else setPages([])},[notebookId,loc.key]);
 useEffect(()=>{if(current){setPageTitle(current.title);setPageDate(current.page_date);setContent(current.content||'')}},[current?.id]);

 const openNotebook=(id:number)=>nav(`/notebooks/${id}`);
 const openPage=(page:Page)=>nav(`/notebooks/${page.notebook_id}/pages/${page.id}`);
 const filteredPages=useMemo(()=>pages.filter(page=>`${page.title} ${page.content.replace(/<[^>]*>/g,' ')}`.toLocaleLowerCase().includes(pageQuery.trim().toLocaleLowerCase())),[pages,pageQuery]);
 const filteredNotebooks=useMemo(()=>notebooks.filter(n=>n.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase())),[notebooks,query]);
 const orderedPages=useMemo(()=>[...pages].sort((a,b)=>a.position-b.position),[pages]);
 const pageIndex=orderedPages.findIndex(page=>page.id===pageId);

 const openForm=(mode:'create'|'edit',notebook?:Notebook)=>{setTarget(notebook||null);setName(notebook?.title||'');setDescription(notebook?.description||'');setColor(notebook?.cover_color||'#71866b');setDialog(mode)};
 const saveNotebook=async()=>{try{if(dialog==='edit'&&target)await api.updateNotebook(target.id,{title:name,description,cover_color:color,icon:target.icon});else{const made=await api.createNotebook({title:name,description,cover_color:color,icon:'BookOpen'});await reloadNotebooks();setDialog(null);openNotebook(made.id);return}setDialog(null);await reloadNotebooks()}catch(e){setError(e instanceof Error?e.message:'Unable to save notebook')}};
 const deleteNotebook=async(notebook:Notebook)=>{if(!window.confirm(`Delete “${notebook.title}” and all its pages?`))return;try{await api.deleteNotebook(notebook.id);if(notebook.id===notebookId)nav('/');await reloadNotebooks()}catch(e){setError(e instanceof Error?e.message:'Unable to delete notebook')}};
 const createPage=async()=>{if(!notebookId)return;try{const page=await api.createPage(notebookId,{title:'Untitled page',content:'',page_date:localToday(),position:pages.length});setPages(old=>[...old,page]);await reloadNotebooks();openPage(page)}catch(e){setError(e instanceof Error?e.message:'Unable to create page')}};
 const deletePage=async()=>{if(!current)return;if(!window.confirm(`Delete “${current.title}”?`))return;try{await api.deletePage(current.id);nav(`/notebooks/${notebookId}`);setPages(old=>old.filter(p=>p.id!==current.id));await reloadNotebooks()}catch(e){setError(e instanceof Error?e.message:'Unable to delete page')}};

 useEffect(()=>{
   if(!current)return;
   window.clearTimeout(saveTimer.current);setSaveStatus('Unsaved');
   saveTimer.current=window.setTimeout(async()=>{try{setSaveStatus('Saving…');await api.updatePage(current.id,{title:pageTitle,content,page_date:pageDate});setSaveStatus('Saved');await reloadNotebooks()}catch{setSaveStatus('Unable to save')}},700);
   return()=>window.clearTimeout(saveTimer.current);
 },[current?.id,pageTitle,pageDate,content,reloadNotebooks]);
 useEffect(()=>{const key=(event:KeyboardEvent)=>{if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){event.preventDefault();setGlobalSearch(v=>!v)}if(event.key==='Escape'){setGlobalSearch(false);setDialog(null)}};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)},[]);

 return <div className={`app${dark?' dark':''}`}>
  <Sidebar notebooks={notebooks} active={notebookId} onHome={()=>nav('/')} onNotebook={openNotebook} onSearch={()=>{setQuery('');setGlobalSearch(true)}} onNew={()=>openForm('create')}/>
  <main className="main-area">
   <header className="topbar"><div className="crumbs"><button onClick={()=>nav('/')}>My library</button>{active&&<><ChevronRight size={15}/><button onClick={()=>openNotebook(active.id)}>{active.title}</button></>}{current&&<><ChevronRight size={15}/><span>{current.title}</span></>}</div><div className="top-actions">{current&&<span className="save-state"><i className={saveStatus==='Saving…'?'saving':''}/>{saveStatus}</span>}<button className="icon-button" aria-label="Toggle theme" onClick={()=>setDark(v=>!v)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button><div className="avatar avatar-small">J</div></div></header>
   {error&&<div className="error-banner">{error}</div>}
   {loading?<div className="loading"><span className="spinner"/> Loading library…</div>:current?<section className="page-screen">
    <div className="page-screen-head"><button className="back-link" onClick={()=>nav(`/notebooks/${notebookId}`)}><ArrowLeft size={16}/>{active?.title||'Notebook'}</button><div className="page-nav"><button className="icon-button" disabled={pageIndex<=0} onClick={()=>openPage(orderedPages[pageIndex-1])}><ChevronLeft size={18}/></button><span>{pageIndex+1} / {pages.length}</span><button className="icon-button" disabled={pageIndex===orderedPages.length-1} onClick={()=>openPage(orderedPages[pageIndex+1])}><ChevronRight size={18}/></button><button className="icon-button delete-page" onClick={deletePage} aria-label="Delete page"><Trash2 size={16}/></button></div></div>
    <article className="paper"><div className="paper-content"><div className="page-date"><CalendarDays size={16}/><input type="date" aria-label="Page date" value={pageDate} onChange={e=>setPageDate(e.target.value)}/><span><Check size={14}/>{saveStatus}</span></div><input className="page-title" value={pageTitle} onChange={e=>setPageTitle(e.target.value)} placeholder="Untitled page"/><div className="paper-rule"/><Editor value={content} onChange={setContent}/></div><footer className="paper-footer">{active?.title} <span>·</span> {shortDate(pageDate)}</footer></article>
   </section>:notebookId&&active?<section className="notebook-screen">
    <div className="notebook-heading"><div className="notebook-symbol" style={{background:active.cover_color}}><BookOpen size={26}/></div><div><span className="overline">NOTEBOOK</span><h1>{active.title}</h1><p>{active.description||'A quiet place to collect what you learn.'}</p></div><button className="button secondary notebook-options" onClick={()=>openForm('edit',active)}>Edit notebook</button></div>
    <div className="section-heading"><div><h2>Pages</h2><p>{pageQuery?`${filteredPages.length} of ${pages.length} pages`:`${pages.length} ${pages.length===1?'page':'pages'}`}</p></div><button className="button primary" onClick={createPage}><Plus size={17}/>New page</button></div>
    <label className="page-search"><Search size={19}/><input value={pageQuery} onChange={e=>setPageQuery(e.target.value)} placeholder={`Search ${active.title} pages by title or content…`}/>{pageQuery&&<button type="button" onClick={()=>setPageQuery('')}>Clear</button>}</label>
    {pages.length===0?<div className="empty-state"><div className="empty-icon"><Files size={25}/></div><h3>Your first page starts here</h3><p>Capture a new idea, lesson, or anything worth remembering.</p><button className="button primary" onClick={createPage}><Plus size={17}/>Create a page</button></div>:filteredPages.length===0?<div className="empty-state"><div className="empty-icon"><Search size={24}/></div><h3>No matching pages</h3><p>Try another title or word from your notes.</p></div>:<div className="page-list">{filteredPages.map((page,index)=><button className="page-row" key={page.id} onClick={()=>openPage(page)}><span className="page-number">{String(index+1).padStart(2,'0')}</span><span className="page-row-copy"><b>{page.title}</b><small>{page.content.replace(/<[^>]*>/g,' ').slice(0,125)||'No writing yet'}</small></span><time>{shortDate(page.page_date)}</time><ChevronRight size={17}/></button>)}</div>}
   </section>:<section className="dashboard"><div className="welcome-row"><div><span className="overline">YOUR PERSONAL LIBRARY</span><h1>A little progress, <em>every day.</em></h1><p>A home for everything you’re learning.</p></div><button className="button primary" onClick={()=>openForm('create')}><Plus size={17}/>New notebook</button></div><div className="stats"><div className="stat"><span className="stat-icon"><BookOpen size={19}/></span><div><b>{notebooks.length}</b><small>Notebooks</small></div></div><div className="stat"><span className="stat-icon"><Files size={19}/></span><div><b>{notebooks.reduce((sum,n)=>sum+n.page_count,0)}</b><small>Pages written</small></div></div><div className="stat"><span className="stat-icon"><FolderOpen size={19}/></span><div><b>One library</b><small>For all your ideas</small></div></div></div><div className="section-heading library-heading"><div><h2>Your library</h2><p>Choose a notebook to continue learning</p></div><button className="text-link" onClick={()=>openForm('create')}><Plus size={16}/>Add notebook</button></div>{notebooks.length?<div className="book-grid">{notebooks.map(n=><NotebookCard key={n.id} notebook={n} onOpen={()=>openNotebook(n.id)} onEdit={()=>openForm('edit',n)} onDelete={()=>deleteNotebook(n)}/>)}</div>:<div className="empty-state"><div className="empty-icon"><BookOpen size={25}/></div><h3>Your library is ready</h3><p>Create a notebook for a subject, project, or curiosity.</p><button className="button primary" onClick={()=>openForm('create')}><Plus size={17}/>Create your first notebook</button></div>}</section>}
  </main>
  {globalSearch&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setGlobalSearch(false)}}><div className="search-modal"><div className="search-input"><Search size={19}/><input autoFocus value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a notebook by name…"/><kbd>Esc</kbd><button className="icon-button" onClick={()=>setGlobalSearch(false)}><X size={18}/></button></div><div className="search-list">{!query?<div className="search-tip">Type a notebook name to search your library</div>:filteredNotebooks.length?filteredNotebooks.map(n=><button className="search-result" key={n.id} onClick={()=>{setGlobalSearch(false);openNotebook(n.id)}}><span className="result-icon"><BookOpen size={17}/></span><span><b>{n.title}</b><small>{n.page_count} {n.page_count===1?'page':'pages'}</small></span><ChevronRight size={17}/></button>):<div className="search-tip">No notebooks found for “{query}”</div>}</div><div className="search-foot">Notebook search <span>Ctrl K</span></div></div></div>}
  {dialog&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setDialog(null)}}><div className="modal"><button className="icon-button modal-close" onClick={()=>setDialog(null)}><X size={18}/></button><div className="modal-mark"><BookOpen size={20}/></div><h2>{dialog==='create'?'Create a notebook':'Edit notebook'}</h2><p>Give your ideas a place of their own.</p><label>Notebook name<input autoFocus value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Learning Java"/></label><label>Description <span>Optional</span><textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="What will you collect here?" rows={2}/></label><label>Cover color<div className="color-swatches">{['#71866b','#b78c65','#71839a','#927d9c','#c77961','#bd9b4f'].map(c=><button key={c} aria-label={`Select ${c}`} className={color===c?'chosen':''} style={{background:c}} onClick={()=>setColor(c)}/>)}</div></label><button className="button primary save-notebook" disabled={!name.trim()} onClick={saveNotebook}>{dialog==='create'?'Create notebook':'Save changes'}</button></div></div>}
 </div>
}

export default function App(){return <Routes><Route path="/" element={<Workspace/>}/><Route path="/notebooks/:notebookId" element={<Workspace/>}/><Route path="/notebooks/:notebookId/pages/:pageId" element={<Workspace/>}/><Route path="*" element={<Workspace/>}/></Routes>}
