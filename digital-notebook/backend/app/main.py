from datetime import date, datetime
from pathlib import Path
from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, ConfigDict
from sqlalchemy import Boolean, Column, Date, DateTime, ForeignKey, Integer, String, Text, create_engine
from sqlalchemy.orm import Session, declarative_base, relationship, sessionmaker

ROOT=Path(__file__).resolve().parents[2]
(ROOT/'data').mkdir(exist_ok=True)
DB_URL=f"sqlite:///{(ROOT/'data'/'stillnote.db').as_posix()}"
engine=create_engine(DB_URL,connect_args={"check_same_thread":False})
SessionLocal=sessionmaker(bind=engine,autoflush=False,autocommit=False)
Base=declarative_base()

class Notebook(Base):
    __tablename__='notebooks'
    id=Column(Integer,primary_key=True,index=True)
    title=Column(String(120),nullable=False)
    description=Column(Text,default='')
    cover_color=Column(String(24),default='#71866b')
    icon=Column(String(40),default='BookOpen')
    created_at=Column(DateTime,default=datetime.utcnow)
    updated_at=Column(DateTime,default=datetime.utcnow,onupdate=datetime.utcnow)
    pages=relationship('Page',back_populates='notebook',cascade='all, delete-orphan',order_by='Page.position')

class Page(Base):
    __tablename__='pages'
    id=Column(Integer,primary_key=True,index=True)
    notebook_id=Column(Integer,ForeignKey('notebooks.id',ondelete='CASCADE'),nullable=False)
    title=Column(String(200),nullable=False,default='Untitled page')
    content=Column(Text,default='')
    page_date=Column(Date,default=date.today)
    position=Column(Integer,default=0)
    created_at=Column(DateTime,default=datetime.utcnow)
    updated_at=Column(DateTime,default=datetime.utcnow,onupdate=datetime.utcnow)
    is_pinned=Column(Boolean,default=False)
    notebook=relationship('Notebook',back_populates='pages')

Base.metadata.create_all(engine)

class NotebookIn(BaseModel):
    title:str
    description:str=''
    cover_color:str='#71866b'
    icon:str='BookOpen'
class NotebookOut(NotebookIn):
    id:int
    created_at:datetime
    updated_at:datetime
    page_count:int=0
    model_config=ConfigDict(from_attributes=True)
class PageIn(BaseModel):
    title:str='Untitled page'
    content:str=''
    page_date:date|None=None
    position:int|None=None
    is_pinned:bool=False
class PageOut(PageIn):
    id:int
    notebook_id:int
    created_at:datetime
    updated_at:datetime
    model_config=ConfigDict(from_attributes=True)

app=FastAPI(title='Stillnote API')
app.add_middleware(CORSMiddleware,allow_origins=['http://localhost:5173','http://127.0.0.1:5173'],allow_methods=['*'],allow_headers=['*'])
def db_session():
    db=SessionLocal()
    try: yield db
    finally: db.close()
def notebook_schema(n):
    return NotebookOut(id=n.id,title=n.title,description=n.description or '',cover_color=n.cover_color,icon=n.icon,created_at=n.created_at,updated_at=n.updated_at,page_count=len(n.pages))
def required(model,ident,db):
    obj=db.get(model,ident)
    if obj is None: raise HTTPException(404,f'{model.__name__} not found')
    return obj

@app.get('/api/notebooks',response_model=list[NotebookOut])
def list_notebooks(db:Session=Depends(db_session)):
    return [notebook_schema(n) for n in db.query(Notebook).order_by(Notebook.updated_at.desc()).all()]
@app.post('/api/notebooks',response_model=NotebookOut,status_code=201)
def create_notebook(data:NotebookIn,db:Session=Depends(db_session)):
    if not data.title.strip(): raise HTTPException(422,'Notebook name is required')
    obj=Notebook(**data.model_dump());db.add(obj);db.commit();db.refresh(obj);return notebook_schema(obj)
@app.get('/api/notebooks/{ident}',response_model=NotebookOut)
def get_notebook(ident:int,db:Session=Depends(db_session)):
    return notebook_schema(required(Notebook,ident,db))
@app.put('/api/notebooks/{ident}',response_model=NotebookOut)
def update_notebook(ident:int,data:NotebookIn,db:Session=Depends(db_session)):
    obj=required(Notebook,ident,db)
    for key,value in data.model_dump().items(): setattr(obj,key,value)
    db.commit();db.refresh(obj);return notebook_schema(obj)
@app.delete('/api/notebooks/{ident}',status_code=204)
def delete_notebook(ident:int,db:Session=Depends(db_session)):
    db.delete(required(Notebook,ident,db));db.commit();return Response(status_code=204)
@app.get('/api/notebooks/{ident}/pages',response_model=list[PageOut])
def list_pages(ident:int,db:Session=Depends(db_session)):
    required(Notebook,ident,db)
    return db.query(Page).filter_by(notebook_id=ident).order_by(Page.position,Page.page_date.desc()).all()
@app.post('/api/notebooks/{ident}/pages',response_model=PageOut,status_code=201)
def create_page(ident:int,data:PageIn,db:Session=Depends(db_session)):
    required(Notebook,ident,db)
    values=data.model_dump();values['page_date']=values['page_date'] or date.today()
    values['position']=values['position'] if values['position'] is not None else db.query(Page).filter_by(notebook_id=ident).count()
    obj=Page(notebook_id=ident,**values);db.add(obj);db.commit();db.refresh(obj);return obj
@app.get('/api/pages/{ident}',response_model=PageOut)
def get_page(ident:int,db:Session=Depends(db_session)):
    return required(Page,ident,db)
@app.put('/api/pages/{ident}',response_model=PageOut)
def update_page(ident:int,data:PageIn,db:Session=Depends(db_session)):
    obj=required(Page,ident,db)
    for key,value in data.model_dump(exclude_unset=True).items():
        if value is not None: setattr(obj,key,value)
    db.commit();db.refresh(obj);return obj
@app.delete('/api/pages/{ident}',status_code=204)
def delete_page(ident:int,db:Session=Depends(db_session)):
    db.delete(required(Page,ident,db));db.commit();return Response(status_code=204)
