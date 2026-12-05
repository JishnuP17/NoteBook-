import type {Notebook,Page} from './types';
const API=import.meta.env.VITE_API_URL ?? '/api';
async function request<T>(path:string,init?:RequestInit):Promise<T>{
  const response=await fetch(API+path,{...init,headers:{'Content-Type':'application/json',...init?.headers}});
  if(!response.ok){let message='Request failed';try{message=(await response.json()).detail||message}catch{}throw new Error(message)}
  return response.status===204?undefined as T:response.json();
}
export const api={
  authStatus:()=>request<{protected:boolean;authenticated:boolean}>('/auth/status'),
  login:(password:string)=>request<{protected:boolean;authenticated:boolean}>('/auth/login',{method:'POST',body:JSON.stringify({password})}),
  logout:()=>request<{protected:boolean;authenticated:boolean}>('/auth/logout',{method:'POST'}),
  notebooks:()=>request<Notebook[]>('/notebooks'),
  createNotebook:(data:Partial<Notebook>)=>request<Notebook>('/notebooks',{method:'POST',body:JSON.stringify(data)}),
  updateNotebook:(id:number,data:Partial<Notebook>)=>request<Notebook>(`/notebooks/${id}`,{method:'PUT',body:JSON.stringify(data)}),
  deleteNotebook:(id:number)=>request<void>(`/notebooks/${id}`,{method:'DELETE'}),
  pages:(notebookId:number)=>request<Page[]>(`/notebooks/${notebookId}/pages`),
  createPage:(notebookId:number,data:Partial<Page>)=>request<Page>(`/notebooks/${notebookId}/pages`,{method:'POST',body:JSON.stringify(data)}),
  updatePage:(id:number,data:Partial<Page>)=>request<Page>(`/pages/${id}`,{method:'PUT',body:JSON.stringify(data)}),
  deletePage:(id:number)=>request<void>(`/pages/${id}`,{method:'DELETE'}),
};
