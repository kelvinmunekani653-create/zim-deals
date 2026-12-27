
import { useEffect, useMemo, useState } from 'react'
import { Search, ShoppingCart, Store, UserRound, Menu, Heart, MapPin, PackagePlus, LogOut, X, SlidersHorizontal, Zap } from 'lucide-react'
import { supabase, money } from './lib'

type Product = { id: string; title: string; description?: string; price: number; image_url?: string; category: string; location?: string; seller_id?: string; stock?: number }

const demo: Product[] = [
  {id:'d1',title:'Wireless Bluetooth Headphones',price:24.99,category:'Electronics',location:'Harare',image_url:'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=800',description:'Comfortable wireless headphones with rich sound.'},
  {id:'d2',title:'Everyday Casual Sneakers',price:32,category:'Fashion',location:'Bulawayo',image_url:'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800',description:'Versatile everyday sneakers.'},
  {id:'d3',title:'Modern Living Room Chair',price:89,category:'Home & Furniture',location:'Harare',image_url:'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=800',description:'A clean, modern accent chair.'},
  {id:'d4',title:'Smart Fitness Watch',price:39.5,category:'Electronics',location:'Mutare',image_url:'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800',description:'Track your activity and daily goals.'},
  {id:'d5',title:'Skincare Essentials Set',price:18.75,category:'Beauty',location:'Gweru',image_url:'https://images.unsplash.com/photo-1608571423902-eed4a5ad8108?w=800',description:'A simple daily skincare set.'},
  {id:'d6',title:'Travel Backpack',price:27,category:'Fashion',location:'Harare',image_url:'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800',description:'A practical backpack for everyday use.'},
  {id:'d7',title:'Kitchen Cookware Set',price:54,category:'Home & Furniture',location:'Chitungwiza',image_url:'https://images.unsplash.com/photo-1556911220-e15b29be8c8f?w=800',description:'Useful cookware for your kitchen.'},
  {id:'d8',title:'Portable Bluetooth Speaker',price:29,category:'Electronics',location:'Masvingo',image_url:'https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=800',description:'Compact speaker for music on the go.'}
]

const categories = ['All deals','Electronics','Fashion','Home & Furniture','Beauty','Sports','Phones','Appliances','Books','Groceries']

export default function App(){
  const [products,setProducts]=useState<Product[]>(demo),[query,setQuery]=useState(''),[category,setCategory]=useState('All deals'),[cart,setCart]=useState<Product[]>([]),[user,setUser]=useState<any>(null),[authOpen,setAuthOpen]=useState(false),[sellOpen,setSellOpen]=useState(false),[mobileMenu,setMobileMenu]=useState(false),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[authMode,setAuthMode]=useState<'in'|'up'>('in'),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false)

  useEffect(()=>{
    if(!supabase)return
    supabase.auth.getSession().then(({data})=>setUser(data.session?.user??null))
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_e,s)=>setUser(s?.user??null))
    return()=>subscription.unsubscribe()
  },[])

  useEffect(()=>{
    if(!supabase)return
    supabase.from('products').select('id,title,description,price,image_url,category,location,seller_id,stock').eq('status','active').order('created_at',{ascending:false}).then(({data,error})=>{
      if(!error&&data)setProducts(data as Product[])
    })
  },[])

  const shown=useMemo(()=>products.filter(p=>(category==='All deals'||p.category===category)&&(`${p.title} ${p.category} ${p.location??''}`).toLowerCase().includes(query.toLowerCase())),[products,category,query])

  async function authenticate(e:React.FormEvent){
    e.preventDefault()

    if(!supabase){
      setNotice('Supabase is not connected.')
      return
    }

    setBusy(true)
    setNotice('')

    try{
      const result = authMode === 'in'
        ? await supabase.auth.signInWithPassword({email,password})
        : await supabase.auth.signUp({email,password})

      if(result.error){
        setNotice(result.error.message)
        return
      }

      if(authMode === 'up' && !result.data.session){
        setNotice('Account created! Please check your email and confirm your account before signing in.')
        setAuthOpen(false)
        return
      }

      if(result.data.session){
        setUser(result.data.session.user)
        setNotice(authMode === 'up'
          ? 'Your account has been created successfully!'
          : 'Welcome back to ZIM DEALS!')
        setAuthOpen(false)
      }else{
        setNotice('Please check your email to confirm your account.')
      }

    }catch(error){
      setNotice(
        error instanceof Error
          ? error.message
          : 'Something went wrong. Please try again.'
      )
    }finally{
      setBusy(false)
    }
  }

  async function signOut(){
    await supabase?.auth.signOut()
    setUser(null)
  }

  async function publish(e:React.FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(!supabase||!user){
      setNotice('Sign in with your seller account to list a product.')
      return
    }
    const f=new FormData(e.currentTarget)
    setBusy(true)
    const {error}=await supabase.from('products').insert({
      title:f.get('title'),
      description:f.get('description'),
      price:Number(f.get('price')),
      category:f.get('category'),
      image_url:f.get('image_url'),
      location:f.get('location'),
      seller_id:user.id,
      status:'active',
      stock:Number(f.get('stock')||1)
    })
    setBusy(false)
    if(error)setNotice(error.message)
    else{
      setNotice('Your product listing has been submitted.')
      setSellOpen(false)
      const {data}=await supabase.from('products').select('*').eq('status','active').order('created_at',{ascending:false})
      if(data)setProducts(data as Product[])
    }
  }

  function addToCart(p:Product){
    setCart(c=>[...c,p])
    setNotice(`${p.title} added to your cart.`)
  }

  return <div className="app">
    <div className="topline">Zimbabwe's online marketplace <span>Buy local. Sell more. Deal better.</span></div>

    <header className="header">
      <a className="brand" href="#"><span className="brandmark">ZD</span><span>ZIM <b>DEALS</b><small>BUY • SELL • SAVE</small></span></a>
      <div className="search">
        <Search size={19}/>
        <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search for phones, fashion, appliances..."/>
        <button onClick={()=>setQuery(query.trim())}>Search</button>
      </div>
      <nav>
        <button className="navbtn" onClick={()=>setSellOpen(true)}><Store size={19}/><span>Sell</span></button>
        <button className="navbtn" onClick={()=>setAuthOpen(true)}><UserRound size={19}/><span>{user?'Account':'Sign in'}</span></button>
        <button className="navbtn cartbtn" onClick={()=>setNotice(`Your cart has ${cart.length} item(s). Checkout will be enabled after payment setup.`)}><ShoppingCart size={20}/><span>Cart</span><i>{cart.length}</i></button>
        <button className="hamb" onClick={()=>setMobileMenu(!mobileMenu)}><Menu/></button>
      </nav>
    </header>

    <div className={`categorybar ${mobileMenu?'open':''}`}>
      {categories.map(c=><button key={c} className={category===c?'selected':''} onClick={()=>{setCategory(c);setMobileMenu(false)}}>{c}</button>)}
    </div>

    <main>
      <section className="hero">
        <div className="herotext">
          <div className="eyebrow"><Zap size={14}/> THE MARKETPLACE FOR EVERYONE</div>
          <h1>Find your next<br/><em>great deal.</em></h1>
          <p>Discover amazing products from sellers across Zimbabwe. Shop smarter, sell easier, all in one place.</p>
          <div className="heroactions">
            <button className="primary" onClick={()=>document.getElementById('products')?.scrollIntoView({behavior:'smooth'})}>Explore deals <span>→</span></button>
            <button className="secondary" onClick={()=>setSellOpen(true)}>Start selling</button>
          </div>
          <div className="heronote"><span>✓</span> A growing marketplace for Zimbabwe</div>
        </div>
        <div className="heroart">
          <div className="orbit orbit1"></div>
          <div className="orbit orbit2"></div>
          <div className="heroemoji">🛍️</div>
          <div className="floatcard fc1">📦 <span><b>Great finds</b><small>Every day</small></span></div>
          <div className="floatcard fc2">✨ <span><b>Local sellers</b><small>Across Zimbabwe</small></span></div>
          <div className="floatcard fc3">🏷️ <span><b>Great prices</b><small>More value</small></span></div>
        </div>
      </section>

      <section className="benefits">
        <div><span>🚚</span><p><b>Shop across Zimbabwe</b><small>Discover products from local sellers</small></p></div>
        <div><span>🔒</span><p><b>Shop with confidence</b><small>Clear product and seller information</small></p></div>
        <div><span>🤝</span><p><b>Sell to more people</b><small>Reach customers online</small></p></div>
      </section>

      <section className="products" id="products">
        <div className="sectionhead">
          <div>
            <div className="eyebrow dark">HANDPICKED FOR YOU</div>
            <h2>Explore popular deals</h2>
            <p>Browse products from the ZIM DEALS marketplace.</p>
          </div>
          <div className="resultcount"><SlidersHorizontal size={16}/> {shown.length} products</div>
        </div>
        <div className="productgrid">
          {shown.map(p=><article className="product" key={p.id}>
            <div className="productimage">
              <img src={p.image_url||'https://placehold.co/600x500?text=ZIM+DEALS'} alt={p.title} onError={e=>(e.currentTarget.src='https://placehold.co/600x500?text=ZIM+DEALS')}/>
              <button className="heart" aria-label="Save product" onClick={()=>setNotice('Sign in to save your favourite products.')}><Heart size={18}/></button>
            </div>
            <div className="productinfo">
              <span className="tag">{p.category}</span>
              <h3>{p.title}</h3>
              <div className="location"><MapPin size={13}/>{p.location||'Zimbabwe'}</div>
              <div className="productbottom">
                <b>{money(Number(p.price))}</b>
                <button onClick={()=>addToCart(p)} aria-label="Add to cart"><ShoppingCart size={17}/></button>
              </div>
            </div>
          </article>)}
        </div>
        {shown.length===0&&<div className="empty">No products found. Try another search or category.</div>}
      </section>

      <section className="sellbanner">
        <div>
          <span className="eyebrow">GOT SOMETHING TO SELL?</span>
          <h2>Your products deserve<br/>a bigger audience.</h2>
          <p>Open your seller account and start listing products on ZIM DEALS.</p>
          <button className="lightbtn" onClick={()=>setSellOpen(true)}>Become a seller →</button>
        </div>
        <div className="sellillustration">🏪</div>
      </section>
    </main>

    <footer>
      <div className="brand footerbrand"><span className="brandmark">ZD</span><span>ZIM <b>DEALS</b><small>BUY • SELL • SAVE</small></span></div>
      <p>Zimbabwe's marketplace for buyers and sellers.</p>
      <small>© 2026 ZIM DEALS. Marketplace preview.</small>
    </footer>

    {notice&&<div className="toast" role="status">{notice}<button onClick={()=>setNotice('')}><X size={16}/></button></div>}

    {authOpen&&<div className="overlay" onClick={()=>setAuthOpen(false)}>
      <form className="modal" onSubmit={authenticate} onClick={e=>e.stopPropagation()}>
        <button type="button" className="close" onClick={()=>setAuthOpen(false)}><X/></button>
        <div className="eyebrow dark">WELCOME TO ZIM DEALS</div>
        <h2>{authMode==='in'?'Sign in':'Create your account'}</h2>
        <p>Buy and sell with one marketplace account.</p>
        <label>Email address<input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
        <label>Password<input required minLength={6} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label>
        <button className="primary full" disabled={busy}>{busy?'Please wait...':authMode==='in'?'Sign in':'Create account'}</button>
        <p className="switch">{authMode==='in'?"New to ZIM DEALS?":"Already have an account?"} <button type="button" onClick={()=>setAuthMode(authMode==='in'?'up':'in')}>{authMode==='in'?'Create account':'Sign in'}</button></p>
      </form>
    </div>}

    {sellOpen&&<div className="overlay" onClick={()=>setSellOpen(false)}>
      <form className="modal sellmodal" onSubmit={publish} onClick={e=>e.stopPropagation()}>
        <button type="button" className="close" onClick={()=>setSellOpen(false)}><X/></button>
        <div className="eyebrow dark">SELL ON ZIM DEALS</div>
        <h2>List a product</h2>
        <p>Sign in first, then add the details buyers need.</p>
        <label>Product name<input name="title" required placeholder="e.g. Samsung Galaxy phone"/></label>
        <label>Description<textarea name="description" placeholder="Describe the product and its condition"/></label>
        <div className="twofields">
          <label>Price (USD)<input name="price" type="number" min="0.01" step="0.01" required placeholder="25.00"/></label>
          <label>Stock quantity<input name="stock" type="number" min="1" defaultValue="1"/></label>
        </div>
        <label>Category<select name="category" required>{categories.slice(1).map(c=><option key={c}>{c}</option>)}</select></label>
        <label>Photo URL<input name="image_url" type="url" placeholder="https://..."/></label>
        <label>City / location<input name="location" placeholder="Harare"/></label>
        <button className="primary full" disabled={busy}><PackagePlus size={17}/> {busy?'Publishing...':'Publish product'}</button>
        {!user&&<small className="hint">You'll need to sign in before your product can be published.</small>}
      </form>
    </div>}
  </div>
}
