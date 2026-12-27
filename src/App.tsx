
import { useEffect, useMemo, useState } from 'react'
import {
  Search, ShoppingCart, Store, UserRound, Menu, Heart, MapPin,
  PackagePlus, X, SlidersHorizontal, Zap, ShieldCheck, Check,
  Ban, RefreshCw
} from 'lucide-react'
import { supabase, money } from './lib'

type Product = {
  id: string
  title: string
  description?: string
  price: number
  image_url?: string
  category: string
  location?: string
  seller_id?: string
  stock?: number
  status?: string
}

type SellerApplication = {
  id: string
  user_id: string
  store_name: string
  description?: string
  status: string
  created_at?: string
}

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

const categories = [
  'All deals','Electronics','Fashion','Home & Furniture','Beauty',
  'Sports','Phones','Appliances','Books','Groceries'
]

export default function App() {
  const [products,setProducts] = useState<Product[]>(demo)
  const [query,setQuery] = useState('')
  const [category,setCategory] = useState('All deals')
  const [cart,setCart] = useState<Product[]>([])
  const [user,setUser] = useState<any>(null)

  const [authOpen,setAuthOpen] = useState(false)
  const [sellOpen,setSellOpen] = useState(false)
  const [sellerOpen,setSellerOpen] = useState(false)
  const [sellerStatus,setSellerStatus] = useState<string|null>(null)

  const [isAdmin,setIsAdmin] = useState(false)
  const [adminChecking,setAdminChecking] = useState(false)
  const [adminOpen,setAdminOpen] = useState(false)
  const [applications,setApplications] = useState<SellerApplication[]>([])
  const [adminProducts,setAdminProducts] = useState<Product[]>([])
  const [adminLoading,setAdminLoading] = useState(false)

  const [mobileMenu,setMobileMenu] = useState(false)
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  const [authMode,setAuthMode] = useState<'in'|'up'>('in')
  const [notice,setNotice] = useState('')
  const [busy,setBusy] = useState(false)

  useEffect(() => {
    if(!supabase) return

    supabase.auth.getSession().then(({data}) => {
      setUser(data.session?.user ?? null)
    })

    const {data:{subscription}} =
      supabase.auth.onAuthStateChange((_event,session) => {
        setUser(session?.user ?? null)
      })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if(!supabase || !user) {
      setSellerStatus(null)
      setIsAdmin(false)
      setAdminOpen(false)
      return
    }

    let active = true
    setSellerStatus('checking')
    setAdminChecking(true)

    supabase
      .from('seller_profiles')
      .select('status')
      .eq('user_id',user.id)
      .maybeSingle()
      .then(({data,error}) => {
        if(!active) return
        if(error) {
          setSellerStatus('error')
        } else {
          setSellerStatus(data?.status ?? 'none')
        }
      })

    supabase
      .from('admin_users')
      .select('user_id')
      .eq('user_id',user.id)
      .maybeSingle()
      .then(({data,error}) => {
        if(!active) return
        setIsAdmin(!error && !!data)
        setAdminChecking(false)
      })

    return () => {
      active = false
    }
  }, [user])

  useEffect(() => {
    if(!supabase) return

    supabase
      .from('products')
      .select('id,title,description,price,image_url,category,location,seller_id,stock')
      .eq('status','active')
      .order('created_at',{ascending:false})
      .then(({data,error}) => {
        if(!error && data) setProducts(data as Product[])
      })
  }, [])

  const shown = useMemo(
    () => products.filter(p =>
      (category === 'All deals' || p.category === category) &&
      (`${p.title} ${p.category} ${p.location ?? ''}`)
        .toLowerCase()
        .includes(query.toLowerCase())
    ),
    [products,category,query]
  )

  async function loadAdminData() {
    if(!supabase || !isAdmin) return

    setAdminLoading(true)

    const [sellerResult,productResult] = await Promise.all([
      supabase
        .from('seller_profiles')
        .select('id,user_id,store_name,description,status,created_at')
        .order('created_at',{ascending:false}),
      supabase
        .from('products')
        .select('id,title,description,price,category,location,seller_id,stock,status')
        .order('created_at',{ascending:false})
    ])

    if(sellerResult.error) {
      setNotice('Could not load seller applications: '+sellerResult.error.message)
    } else {
      setApplications((sellerResult.data ?? []) as SellerApplication[])
    }

    if(productResult.error) {
      setNotice('Could not load products: '+productResult.error.message)
    } else {
      setAdminProducts((productResult.data ?? []) as Product[])
    }

    setAdminLoading(false)
  }

  useEffect(() => {
    if(isAdmin && adminOpen) {
      loadAdminData()
    }
  }, [isAdmin,adminOpen])

  async function updateSeller(application:SellerApplication,status:'approved'|'rejected') {
    if(!supabase || !isAdmin) return

    setBusy(true)
    const {error} = await supabase
      .from('seller_profiles')
      .update({status})
      .eq('user_id',application.user_id)

    if(error) {
      setNotice('Could not update seller: '+error.message)
    } else {
      setNotice(`${application.store_name} has been ${status}.`)
      await loadAdminData()
    }

    setBusy(false)
  }

  async function removeProduct(product:Product) {
    if(!supabase || !isAdmin) return

    const confirmed = window.confirm(`Remove "${product.title}" from the marketplace?`)
    if(!confirmed) return

    setBusy(true)

    const {error} = await supabase
      .from('products')
      .update({status:'removed'})
      .eq('id',product.id)

    if(error) {
      setNotice('Could not remove product: '+error.message)
    } else {
      setNotice('Product removed from the marketplace.')
      await loadAdminData()

      const {data} = await supabase
        .from('products')
        .select('id,title,description,price,image_url,category,location,seller_id,stock')
        .eq('status','active')
        .order('created_at',{ascending:false})

      if(data) setProducts(data as Product[])
    }

    setBusy(false)
  }

  async function authenticate(e:React.FormEvent) {
    e.preventDefault()

    if(!supabase) {
      setNotice('Supabase is not connected.')
      return
    }

    setBusy(true)
    setNotice('')

    try {
      const result = authMode === 'in'
        ? await supabase.auth.signInWithPassword({email,password})
        : await supabase.auth.signUp({email,password})

      if(result.error) {
        setNotice(result.error.message)
        return
      }

      if(authMode === 'up' && !result.data.session) {
        setNotice('Account created! Please check your email and confirm your account before signing in.')
        setAuthOpen(false)
        return
      }

      if(result.data.session) {
        setUser(result.data.session.user)
        setNotice(authMode === 'up'
          ? 'Your account has been created successfully!'
          : 'Welcome back to ZIM DEALS!')
        setAuthOpen(false)
      } else {
        setNotice('Please check your email to confirm your account.')
      }
    } catch(error) {
      setNotice(error instanceof Error ? error.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  async function signOut() {
    await supabase?.auth.signOut()
    setUser(null)
    setSellerStatus(null)
    setIsAdmin(false)
    setAdminOpen(false)
    setNotice('You have signed out.')
  }

  function openSellFlow() {
    if(!user) {
      setAuthOpen(true)
      setNotice('Please sign in before applying to become a seller.')
      return
    }

    if(sellerStatus === 'checking') {
      setNotice('Please wait while we check your seller account.')
      return
    }

    if(sellerStatus === 'error') {
      setNotice('We could not check your seller account. Please try again.')
      return
    }

    if(sellerStatus === 'approved') {
      setSellOpen(true)
    } else if(sellerStatus === 'pending') {
      setNotice('Your seller application is awaiting approval.')
    } else {
      setSellerOpen(true)
    }
  }

  async function applySeller(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if(!supabase || !user) {
      setNotice('Please sign in first.')
      return
    }

    const f = new FormData(e.currentTarget)
    setBusy(true)
    setNotice('')

    try {
      const {error} = await supabase
        .from('seller_profiles')
        .insert({
          id:user.id,
          user_id:user.id,
          store_name:f.get('store_name'),
          description:f.get('description'),
          status:'pending'
        })

      if(error) {
        setNotice(error.message)
      } else {
        setSellerStatus('pending')
        setSellerOpen(false)
        setNotice('Seller application submitted! Waiting for admin approval.')
      }
    } catch(error) {
      setNotice(error instanceof Error ? error.message : 'Application failed. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  
  async function publish(e:React.FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if(!supabase || !user) {
      setNotice('Please sign in first.')
      return
    }

    if(sellerStatus !== 'approved') {
      setNotice('You must have an approved seller account to publish products.')
      return
    }

    const f = new FormData(e.currentTarget)
    const photo = f.get('image_file') as File

    if (!photo || photo.size === 0) {
      setNotice('Please select a product photo.')
      return
    }

    if (photo.size > 5 * 1024 * 1024) {
      setNotice('Photo must be smaller than 5 MB.')
      return
    }

    setBusy(true)
    setNotice('')

    try {
      const fileExt = photo.name.split('.').pop() || 'jpg'
      const fileName = `${user.id}/${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(fileName, photo, { upsert: false })

      if (uploadError) {
        setNotice('Photo upload failed: ' + uploadError.message)
        return
      }

      const { data: imageData } = supabase.storage
        .from('product-images')
        .getPublicUrl(fileName)

      const { error } = await supabase.from('products').insert({
        name: f.get('title'),
        title: f.get('title'),
        description: f.get('description'),
        price: Number(f.get('price')),
        category: f.get('category'),
        image_url: imageData.publicUrl,
        location: f.get('location'),
        seller_id: user.id,
        status: 'active',
        stock: Number(f.get('stock') || 1)
      })

      if (error) {
        setNotice('Product publishing failed: ' + error.message)
      } else {
        setNotice('Your product has been published successfully!')
        setSellOpen(false)

        const { data } = await supabase
          .from('products')
          .select('id,title,description,price,image_url,category,location,seller_id,stock')
          .eq('status', 'active')
          .order('created_at', { ascending: false })

        if (data) setProducts(data as Product[])
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Product publishing failed.')
    } finally {
      setBusy(false)
    }
  }


    try {
      const {error} = await supabase.from('products').insert({
        name:f.get('title'),
        title:f.get('title'),
        description:f.get('description'),
        price:Number(f.get('price')),
        category:f.get('category'),
        image_url:f.get('image_url'),
        location:f.get('location'),
        seller_id:user.id,
        status:'active',
        stock:Number(f.get('stock') || 1)
      })
      if(error) {
        setNotice(error.message)
      } else {
        setNotice('Your product listing has been submitted.')
        setSellOpen(false)

        const {data} = await supabase
          .from('products')
          .select('id,title,description,price,image_url,category,location,seller_id,stock')
          .eq('status','active')
          .order('created_at',{ascending:false})

        if(data) setProducts(data as Product[])
      }
    } catch(error) {
      setNotice(error instanceof Error ? error.message : 'Product publishing failed.')
    } finally {
      setBusy(false)
    }
  }

  function addToCart(p:Product) {
    setCart(c => [...c,p])
    setNotice(`${p.title} added to your cart.`)
  }

  const panelStyle:React.CSSProperties = {
    background:'#fff',
    border:'1px solid #e5e7eb',
    borderRadius:14,
    padding:18,
    marginBottom:20,
    color:'#172033'
  }

  const actionStyle:React.CSSProperties = {
    border:0,
    borderRadius:8,
    padding:'9px 12px',
    cursor:'pointer',
    fontWeight:700,
    marginRight:8,
    marginTop:6
  }

  return (
    <div className="app">
      <div className="topline">
        Zimbabwe's online marketplace
        <span>Buy local. Sell more. Deal better.</span>
      </div>

      <header className="header">
        <a className="brand" href="#">
          <span className="brandmark">ZD</span>
          <span>ZIM <b>DEALS</b><small>BUY • SELL • SAVE</small></span>
        </a>

        <div className="search">
          <Search size={19}/>
          <input
            value={query}
            onChange={e=>setQuery(e.target.value)}
            placeholder="Search for phones, fashion, appliances..."
          />
          <button onClick={()=>setQuery(query.trim())}>Search</button>
        </div>

        <nav>
          <button className="navbtn" onClick={openSellFlow}>
            <Store size={19}/><span>Sell</span>
          </button>

          {user ? (
            <>
              <button className="navbtn" onClick={()=>setNotice(`Seller status: ${sellerStatus ?? 'checking'}`)}>
                <UserRound size={19}/><span>Account</span>
              </button>

              {isAdmin && (
                <button className="navbtn" onClick={()=>setAdminOpen(true)}>
                  <ShieldCheck size={19}/><span>Admin</span>
                </button>
              )}

              <button className="navbtn" onClick={signOut}>
                <span>Sign out</span>
              </button>
            </>
          ) : (
            <button className="navbtn" onClick={()=>setAuthOpen(true)}>
              <UserRound size={19}/><span>Sign in</span>
            </button>
          )}

          <button
            className="navbtn cartbtn"
            onClick={()=>setNotice(`Your cart has ${cart.length} item(s). Checkout will be enabled after payment setup.`)}
          >
            <ShoppingCart size={20}/><span>Cart</span><i>{cart.length}</i>
          </button>

          <button className="hamb" onClick={()=>setMobileMenu(!mobileMenu)}>
            <Menu/>
          </button>
        </nav>
      </header>

      <div className={`categorybar ${mobileMenu?'open':''}`}>
        {categories.map(c=>(
          <button
            key={c}
            className={category===c?'selected':''}
            onClick={()=>{
              setCategory(c)
              setMobileMenu(false)
            }}
          >
            {c}
          </button>
        ))}
      </div>

      <main>
        {isAdmin && (
          <section style={{...panelStyle,margin:'20px auto',maxWidth:1100}}>
            <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',flexWrap:'wrap',gap:12}}>
              <div>
                <div style={{color:'#16835d',fontWeight:800,fontSize:13}}>
                  <ShieldCheck size={16} style={{display:'inline',verticalAlign:'middle'}}/> ADMINISTRATOR ACCESS
                </div>
                <h2 style={{margin:'8px 0'}}>Welcome, ZIM DEALS Admin</h2>
                <p style={{margin:0,color:'#64748b'}}>Manage seller applications and marketplace products.</p>
              </div>
              <button
                style={{...actionStyle,background:'#172033',color:'#fff'}}
                onClick={()=>setAdminOpen(true)}
              >
                Open Admin Dashboard
              </button>
            </div>
          </section>
        )}

        <section className="hero">
          <div className="herotext">
            <div className="eyebrow"><Zap size={14}/> THE MARKETPLACE FOR EVERYONE</div>
            <h1>Find your next<br/><em>great deal.</em></h1>
            <p>Discover amazing products from sellers across Zimbabwe. Shop smarter, sell easier, all in one place.</p>
            <div className="heroactions">
              <button
                className="primary"
                onClick={()=>document.getElementById('products')?.scrollIntoView({behavior:'smooth'})}
              >
                Explore deals <span>→</span>
              </button>
              <button className="secondary" onClick={openSellFlow}>
                Start selling
              </button>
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
            {shown.map(p=>(
              <article className="product" key={p.id}>
                <div className="productimage">
                  <img
                    src={p.image_url||'https://placehold.co/600x500?text=ZIM+DEALS'}
                    alt={p.title}
                    onError={e=>(e.currentTarget.src='https://placehold.co/600x500?text=ZIM+DEALS')}
                  />
                  <button
                    className="heart"
                    aria-label="Save product"
                    onClick={()=>setNotice('Sign in to save your favourite products.')}
                  >
                    <Heart size={18}/>
                  </button>
                </div>

                <div className="productinfo">
                  <span className="tag">{p.category}</span>
                  <h3>{p.title}</h3>
                  <div className="location"><MapPin size={13}/>{p.location||'Zimbabwe'}</div>
                  <div className="productbottom">
                    <b>{money(Number(p.price))}</b>
                    <button onClick={()=>addToCart(p)} aria-label="Add to cart">
                      <ShoppingCart size={17}/>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {shown.length===0&&(
            <div className="empty">No products found. Try another search or category.</div>
          )}
        </section>

        <section className="sellbanner">
          <div>
            <span className="eyebrow">GOT SOMETHING TO SELL?</span>
            <h2>Your products deserve<br/>a bigger audience.</h2>
            <p>Open your seller account and start listing products on ZIM DEALS.</p>
            <button className="lightbtn" onClick={openSellFlow}>
              Become a seller →
            </button>
          </div>
          <div className="sellillustration">🏪</div>
        </section>
      </main>

      <footer>
        <div className="brand footerbrand">
          <span className="brandmark">ZD</span>
          <span>ZIM <b>DEALS</b><small>BUY • SELL • SAVE</small></span>
        </div>
        <p>Zimbabwe's marketplace for buyers and sellers.</p>
        <small>© 2026 ZIM DEALS. Marketplace preview.</small>
      </footer>

      {adminOpen && isAdmin && (
        <div className="overlay" onClick={()=>setAdminOpen(false)}>
          <div
            className="modal sellmodal"
            style={{width:'min(950px,96vw)',maxWidth:950,maxHeight:'90vh',overflowY:'auto'}}
            onClick={e=>e.stopPropagation()}
          >
            <button type="button" className="close" onClick={()=>setAdminOpen(false)}>
              <X/>
            </button>

            <div className="eyebrow dark">
              <ShieldCheck size={15} style={{display:'inline',verticalAlign:'middle'}}/> PRIVATE ADMIN AREA
            </div>
            <h2>Admin Dashboard</h2>
            <p>Manage sellers and products on ZIM DEALS.</p>

            <button
              style={{...actionStyle,background:'#172033',color:'#fff'}}
              onClick={loadAdminData}
              disabled={adminLoading}
            >
              <RefreshCw size={15} style={{display:'inline',verticalAlign:'middle'}}/>
              {adminLoading?' Loading...':' Refresh dashboard'}
            </button>

            <div style={{...panelStyle,marginTop:18}}>
              <h3>Seller applications ({applications.filter(a=>a.status==='pending').length} pending)</h3>

              {applications.length===0 ? (
                <p>No seller applications found.</p>
              ) : applications.map(a=>(
                <div key={a.id} style={{borderTop:'1px solid #e5e7eb',padding:'14px 0'}}>
                  <b>{a.store_name}</b>
                  <p style={{margin:'5px 0',color:'#64748b'}}>{a.description||'No description provided.'}</p>
                  <p style={{margin:'5px 0'}}>Status: <b>{a.status}</b></p>
                  <small style={{color:'#64748b'}}>Seller account: {a.user_id}</small>

                  {a.status==='pending' && (
                    <div>
                      <button
                        style={{...actionStyle,background:'#16835d',color:'#fff'}}
                        disabled={busy}
                        onClick={()=>updateSeller(a,'approved')}
                      >
                        <Check size={14} style={{display:'inline',verticalAlign:'middle'}}/> Approve
                      </button>
                      <button
                        style={{...actionStyle,background:'#b42318',color:'#fff'}}
                        disabled={busy}
                        onClick={()=>updateSeller(a,'rejected')}
                      >
                        <Ban size={14} style={{display:'inline',verticalAlign:'middle'}}/> Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div style={panelStyle}>
              <h3>Marketplace products ({adminProducts.length})</h3>

              {adminProducts.length===0 ? (
                <p>No products found.</p>
              ) : adminProducts.map(p=>(
                <div key={p.id} style={{borderTop:'1px solid #e5e7eb',padding:'12px 0'}}>
                  <b>{p.title}</b>
                  <p style={{margin:'5px 0'}}>
                    {money(Number(p.price))} · {p.category} · {p.location||'Zimbabwe'}
                  </p>
                  <p style={{margin:'5px 0'}}>Status: {p.status||'Unknown'}</p>

                  {p.status==='active' && (
                    <button
                      style={{...actionStyle,background:'#b42318',color:'#fff'}}
                      disabled={busy}
                      onClick={()=>removeProduct(p)}
                    >
                      <Ban size={14} style={{display:'inline',verticalAlign:'middle'}}/> Remove listing
                    </button>
                  )}
                </div>
              ))}
            </div>

            <button
              className="primary full"
              type="button"
              onClick={()=>setAdminOpen(false)}
            >
              Close dashboard
            </button>
          </div>
        </div>
      )}

      {notice&&(
        <div className="toast" role="status">
          {notice}
          <button onClick={()=>setNotice('')}><X size={16}/></button>
        </div>
      )}

      {authOpen&&(
        <div className="overlay" onClick={()=>setAuthOpen(false)}>
          <form className="modal" onSubmit={authenticate} onClick={e=>e.stopPropagation()}>
            <button type="button" className="close" onClick={()=>setAuthOpen(false)}>
              <X/>
            </button>
            <div className="eyebrow dark">WELCOME TO ZIM DEALS</div>
            <h2>{authMode==='in'?'Sign in':'Create your account'}</h2>
            <p>Buy and sell with one marketplace account.</p>

            <label>
              Email address
              <input required type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/>
            </label>

            <label>
              Password
              <input required minLength={6} type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/>
            </label>

            <button className="primary full" disabled={busy}>
              {busy?'Please wait...':authMode==='in'?'Sign in':'Create account'}
            </button>

            <p className="switch">
              {authMode==='in'?"New to ZIM DEALS?":"Already have an account?"}
              {' '}
              <button type="button" onClick={()=>setAuthMode(authMode==='in'?'up':'in')}>
                {authMode==='in'?'Create account':'Sign in'}
              </button>
            </p>
          </form>
        </div>
      )}

      {sellerOpen&&(
        <div className="overlay" onClick={()=>setSellerOpen(false)}>
          <form className="modal" onSubmit={applySeller} onClick={e=>e.stopPropagation()}>
            <button type="button" className="close" onClick={()=>setSellerOpen(false)}>
              <X/>
            </button>
            <div className="eyebrow dark">SELL ON ZIM DEALS</div>
            <h2>Become a Seller</h2>
            <p>Tell us about your store to apply for a seller account.</p>

            <label>
              Store name
              <input name="store_name" required placeholder="e.g. Kelvin Electronics"/>
            </label>

            <label>
              Store description
              <textarea name="description" required placeholder="Tell customers what you sell."/>
            </label>

            <button className="primary full" disabled={busy}>
              {busy?'Submitting...':'Submit seller application'}
            </button>
          </form>
        </div>
      )}

      {sellOpen&&(
        <div className="overlay" onClick={()=>setSellOpen(false)}>
          <form className="modal sellmodal" onSubmit={publish} onClick={e=>e.stopPropagation()}>
            <button type="button" className="close" onClick={()=>setSellOpen(false)}>
              <X/>
            </button>
            <div className="eyebrow dark">SELL ON ZIM DEALS</div>
            <h2>List a product</h2>
            <p>Enter the details buyers need.</p>

            <label>
              Product name
              <input name="title" required placeholder="e.g. Samsung Galaxy phone"/>
            </label>

            <label>
              Description
              <textarea name="description" placeholder="Describe the product and its condition"/>
            </label>

            <div className="twofields">
              <label>
                Price (USD)
                <input name="price" type="number" min="0.01" step="0.01" required placeholder="25.00"/>
              </label>
              <label>
                Stock quantity
                <input name="stock" type="number" min="1" defaultValue="1"/>
              </label>
            </div>

            <label>
              Category
              <select name="category" required>
                {categories.slice(1).map(c=><option key={c}>{c}</option>)}
              </select>
            </label>
              <label>
  Product photo
  <input
    name="image_file"
    type="file"
    accept="image/*"
    required
  />
</label>

            <label>
              City / location
              <input name="location" placeholder="Harare"/>
            </label>

            <button className="primary full" disabled={busy}>
              <PackagePlus size={17}/>
              {busy?'Publishing...':'Publish product'}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
