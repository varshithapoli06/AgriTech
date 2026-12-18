import React, {
  useState,
  useEffect,
  createContext,
  useContext,
  useCallback,
  useRef
} from "react";
import {
  Routes,
  Route,
  Link,
  NavLink,
  Navigate,
  useNavigate
} from "react-router-dom";
import {
  Sprout,
  ShoppingBasket,
  MapPin,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Package,
  Leaf,
  UserCircle,
  ShieldCheck,
  Menu,
  X
} from "lucide-react";


import {api,errorText} from './api';
const Auth=createContext(null);
const useAuth=()=>useContext(Auth);
const cash=n=>Number(n).toLocaleString('en-IN',{style:'currency',currency:'INR'});
const date=v=>v?new Date(v).toLocaleString():'—';
const dealOn=p=>p.deal!=='none'&&p.dealPrice>0&&new Date(p.dealEnds)>new Date();
const price=p=>dealOn(p)?p.dealPrice:p.price;
const canBuy=u=>['customer','business'].includes(u?.role);
function useData(path){const [data,setData]=useState([]),[error,setError]=useState(''),[loading,setLoading]=useState(true);const reload=useCallback(async()=>{setLoading(true);setError('');try{setData((await api.get(path)).data);}catch(e){setError(errorText(e));}finally{setLoading(false);}},[path]);useEffect(()=>{reload();},[reload]);return {data,error,loading,reload};}
function Notice({error,success}){return <>{error&&<p className="notice error" role="alert">{error}</p>}{success&&<p className="notice success" role="status">{success}</p>}</>}
function Status({value}){return <span className="status">{String(value).replaceAll('_',' ')}</span>}
function Section({title,subtitle,children}){return <section className="section"><h1>{title}</h1>{subtitle&&<p className="muted subtitle">{subtitle}</p>}{children}</section>}
function Load({query,children}){return <><Notice error={query.error}/>{query.loading?<p>Loading…</p>:query.data.length===0?<p className="empty">No records yet.</p>:children}</>}
function useAction(reload){const [error,setError]=useState(''),[success,setSuccess]=useState(''),[busy,setBusy]=useState(false);async function run(fn,message='Saved successfully.'){setError('');setSuccess('');setBusy(true);try{await fn();setSuccess(message);if(reload)await reload();return true;}catch(e){setError(errorText(e));return false;}finally{setBusy(false);}}return {run,error,success,busy};}
function Field({label,name,type='text',value,onChange,options,required=true,step,min,placeholder}){const props={name,value:value??'',required,onChange:e=>onChange(name,type==='number'?e.target.value:e.target.value),placeholder};return <label className="field">{label}{options?<select {...props}>{options.map(o=><option key={typeof o==='string'?o:o.value} value={typeof o==='string'?o:o.value}>{typeof o==='string'?o:o.label}</option>)}</select>:type==='textarea'?<textarea {...props} rows={3}/>:<input {...props} type={type} step={step} min={min}/>}</label>}
function Check({label,name,value,onChange}){return <label className="check"><input type="checkbox" checked={!!value} onChange={e=>onChange(name,e.target.checked)}/>{label}</label>}
function ImageField({value,onChange}){const [error,setError]=useState('');return <div><Field label="Image URL (optional)" name="image" value={value?.startsWith('data:')?'':value} onChange={onChange} required={false}/><label className="field">Or upload an image (max 2 MB)<input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={e=>{const file=e.target.files?.[0];if(!file)return;if(file.size>2*1024*1024||!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)){setError('Choose a supported image under 2 MB.');return;}setError('');const reader=new FileReader();reader.onload=()=>onChange('image',reader.result);reader.onerror=()=>setError('Could not read image.');reader.readAsDataURL(file);}}/></label><Notice error={error}/>{value&&<div className="image-preview"><img src={value} alt="Preview"/><button type="button" className="secondary" onClick={()=>onChange('image','')}>Remove image</button></div>}</div>}
function Picture({src,land=false}){return src?<img className="cover" src={src} alt={land?'Agricultural land':'Agricultural product'} onError={e=>{e.currentTarget.style.display='none';}}/>:<div className="cover placeholder">{land?<MapPin size={42}/>:<Leaf size={42}/>}</div>}
function App(){const [user,setUser]=useState(null),[loading,setLoading]=useState(true);useEffect(()=>{if(!localStorage.getItem('agritech-token')){setLoading(false);return;}api.get('/auth/me').then(r=>setUser(r.data)).catch(()=>localStorage.removeItem('agritech-token')).finally(()=>setLoading(false));},[]);const signIn=({token,user})=>{localStorage.setItem('agritech-token',token);setUser(user);};const logout=()=>{localStorage.removeItem('agritech-token');setUser(null);};if(loading)return <main className="container">Loading AgriTech…</main>;return <Auth.Provider value={{user,setUser,signIn,logout}}><Nav/><main className="container"><Routes><Route path="/" element={<Home/>}/><Route path="/products" element={<Market/>}/><Route path="/lands" element={<LandMarket/>}/><Route path="/login" element={user?<Navigate to="/dashboard"/>:<Login/>}/><Route path="/register" element={user?<Navigate to="/dashboard"/>:<Login register/>}/><Route path="/dashboard" element={<Guard><Dashboard/></Guard>}/><Route path="/profile" element={<Guard><Profile/></Guard>}/><Route path="/messages" element={<Guard><Messages/></Guard>}/><Route path="/complaints" element={<Guard><Complaints/></Guard>}/><Route path="*" element={<Navigate to="/"/>}/></Routes></main><footer>AgriTech · Connecting farms, markets and communities.</footer></Auth.Provider>}
export default App;
function Guard({children}){return useAuth().user?children:<Navigate to="/login" replace/>}
function Nav() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const menuRef = useRef(null);
  const [menuOpen, setMenuOpen] = useState(false);

  function openMenu() {
    if (!menuRef.current.open) {
      menuRef.current.showModal();
      setMenuOpen(true);
    }
  }

  function closeMenu() {
    menuRef.current?.close();
    setMenuOpen(false);
  }

  function handleLogout() {
    closeMenu();
    logout();
    navigate("/");
  }

  const menuItems = [
    {
      name: "Profile",
      path: "/profile",
      icon: UserCircle,
      private: true
    },
    {
      name: "Dashboard",
      path: "/dashboard",
      icon: LayoutDashboard,
      private: true
    },
    {
      name: "Marketplace",
      path: "/products",
      icon: ShoppingBasket
    },
    {
      name: "Land Leasing",
      path: "/lands",
      icon: MapPin
    },
    {
      name: "Messages",
      path: "/messages",
      icon: MessageCircle,
      private: true
    },
    {
      name: "Complaints",
      path: "/complaints",
      icon: ShieldCheck,
      private: true
    }
  ];

  return (
    <header className="agri-header">

      {/* Top navigation bar */}

      <nav className="agri-navbar">

        <button
          type="button"
          className="menu-toggle"
          onClick={openMenu}
          aria-label="Open menu"
          aria-expanded={menuOpen}
          aria-controls="agri-menu"
        >
          <Menu size={28} />
        </button>

        <Link className="brand" to="/">
          <Sprout size={28} />
          AgriTech
        </Link>

      </nav>

      {/* Left sliding menu */}

      <dialog
        id="agri-menu"
        ref={menuRef}
        className="agri-drawer"
        aria-label="Navigation menu"
        onClose={() => setMenuOpen(false)}
        onClick={e => {
          if (e.target === e.currentTarget) {
            closeMenu();
          }
        }}
      >

        <aside className="sidebar">

          <div className="sidebar-header">

            <Link
              className="sidebar-brand"
              to="/"
              onClick={closeMenu}
            >
              <Sprout size={28} />
              AgriTech
            </Link>

            <button
              type="button"
              className="sidebar-close"
              onClick={closeMenu}
              aria-label="Close menu"
            >
              <X size={24} />
            </button>

          </div>

          {/* User profile */}

          {user && (
            <div className="sidebar-profile">

              <UserCircle size={55} />

              <h3>{user.name}</h3>

              <p>{user.role}</p>

            </div>
          )}

          {/* Navigation options */}

          <div className="sidebar-links">

            {menuItems
              .filter(item => !item.private || user)
              .map(item => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={closeMenu}
                    className={({ isActive }) =>
                      `sidebar-link ${
                        isActive ? "active" : ""
                      }`
                    }
                  >
                    <Icon size={21} />
                    {item.name}
                  </NavLink>
                );
              })}

          </div>

          {/* Login and logout */}

          <div className="sidebar-bottom">

            {user ? (
              <button
                type="button"
                className="sidebar-logout"
                onClick={handleLogout}
              >
                <LogOut size={20} />
                Logout
              </button>
            ) : (
              <>
                <Link
                  to="/login"
                  className="sidebar-link"
                  onClick={closeMenu}
                >
                  Login
                </Link>

                <Link
                  to="/register"
                  className="sidebar-link"onClick={closeMenu}>Register</Link></>)}</div></aside></dialog></header>);}
function Home(){return <><div className="hero"><div><span className="eyebrow">FARM TO MARKET</span><h1>Grow together.<br/>Trade directly.</h1><p>Discover fresh produce, connect with local farmers, and find agricultural land in one digital marketplace.</p><div className="actions"><Link className="button" to="/products">Explore produce</Link><Link className="secondary" to="/lands">Find land</Link></div></div><div className="hero-art"><Sprout size={130}/></div></div><div className="grid cards">{[[ShoppingBasket,'Fresh produce','Browse agricultural products and daily or weekly deals.'],[MapPin,'Land leasing','Find land and request a lease directly from its owner.'],[ShieldCheck,'Connected marketplace','Manage orders, messages and complaints in one place.']].map(([Icon,t,d])=><article className="card" key={t}><Icon className="accent"/><h2>{t}</h2><p className="muted">{d}</p></article>)}</div></>}


function Login({ register = false }) {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "",
    location: ""
  });

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setForm({
      name: "",
      email: "",
      password: "",
      role: "",
      location: ""
    });

    setError("");
  }, [register]);

  const set = (key, value) => {
    setForm(previous => ({
      ...previous,
      [key]: value
    }));
    setError("");
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!form.role) {
      setError("Please select your account type.");
      return;
    }

    setLoading(true);

    try {
      const credentials = {
        email: form.email.trim().toLowerCase(),
        password: form.password,
        role: form.role
      };

      const body = register
        ? {
            ...credentials,
            name: form.name.trim(),
            location: form.location.trim()
          }
        : credentials;

      localStorage.removeItem("agritech-token");

      const response = await api.post(
        register ? "/auth/register" : "/auth/login",
        body
      );

      const { token, user } = response.data;

      if (!token || !user?.id || user.role !== form.role) {
        throw new Error("Invalid authentication response.");
      }

      signIn({ token, user });

      navigate("/dashboard", { replace: true });

    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Section
      title={register ? "Create an account" : "Login to AgriTech"}
    >
      <form
        className="card narrow stack"
        onSubmit={handleSubmit}
      >
        <h3>Select Account Type</h3>

        <div className="role-options">
          <button
            type="button"
            className={`role-option ${
              form.role === "farmer" ? "selected" : ""
            }`}
            onClick={() => set("role", "farmer")}
          >
            👨‍🌾 Farmer
          </button>

          <button
            type="button"
            className={`role-option ${
              form.role === "customer" ? "selected" : ""
            }`}
            onClick={() => set("role", "customer")}
          >
            🛒 Customer
          </button>
        </div>

        <details>
          <summary>Other account types</summary>

          <select
            value={
              ["farmer", "customer"].includes(form.role)
                ? ""
                : form.role
            }
            onChange={e => set("role", e.target.value)}
          >
            <option value="">Select role</option>
            <option value="business">Business Buyer</option>
            <option value="landowner">Landowner</option>

            {!register && (
              <option value="admin">Administrator</option>
            )}
          </select>
        </details>

        {form.role && (
          <p>Selected role: {form.role}</p>
        )}

        <Notice error={error} />

        {register && (
          <Field
            label="Full Name"
            name="name"
            value={form.name}
            onChange={set}
          />
        )}

        <Field
          label="Email Address"
          name="email"
          type="email"
          value={form.email}
          onChange={set}
        />

        <Field
          label="Password"
          name="password"
          type="password"
          value={form.password}
          onChange={set}
        />

        {register && (
          <Field
            label="Location"
            name="location"
            value={form.location}
            onChange={set}
            required={false}
          />
        )}

        <button
          type="submit"
          disabled={loading || !form.role}
        >
          {loading
            ? "Please wait..."
            : register
            ? "Register"
            : "Login"}
        </button>

        <p>
          {register ? (
            <Link to="/login">
              Already registered? Login
            </Link>
          ) : (
            <Link to="/register">
              New user? Register here
            </Link>
          )}
        </p>
      </form>
    </Section>
  );
}

function Market() {
  const { user } = useAuth();
  const q = useData("/products");

  const [search, setSearch] = useState("");

  const products = q.data.filter(product =>
    `${product.name} ${product.category}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <Section
      title="Agricultural Marketplace"
      subtitle="Buy fresh agricultural products directly from farmers."
    >
      <input
        type="text"
        placeholder="Search agricultural products..."
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      <Load query={q}>
        {products.length === 0 ? (
          <p>No matching products found.</p>
        ) : (
          <div className="grid cards">
            {products.map(product => (
              <ProductCard
                key={product._id}
                p={product}
                user={user}
                reload={q.reload}
              />
            ))}
          </div>
        )}
      </Load>
    </Section>
  );
}
function ProductCard({ p, user, reload }) {
  const [qty, setQty] = useState("1");
  const [address, setAddress] = useState("");
  const [open, setOpen] = useState(false);

  const navigate = useNavigate();
  const a = useAction();

  async function requestOrder(e) {
    e.preventDefault();

    const success = await a.run(
      () =>
        api.post("/orders", {
          product: p._id,
          quantity: Number(qty),
          address: address.trim()
        }),
      "Order request sent to farmer successfully."
    );

    if (success) {
      setOpen(false);
      navigate("/dashboard");
    }
  }

  return (
    <article className="card">

      <Picture src={p.image} />

      <div className="actions">
        <Status value={p.category} />

        {p.surplus && (
          <Status value="surplus" />
        )}

        {dealOn(p) && (
          <Status value={`${p.deal} deal`} />
        )}
      </div>

      <h2>{p.name}</h2>

      <p className="muted">
        Farmer: {p.farmer?.farmName || p.farmer?.name}
      </p>

      <p className="muted">
        Location: {p.farmer?.location || "Not specified"}
      </p>

      <p>{p.description}</p>

      <p className="price">
        {cash(price(p))} / {p.unit}

        {dealOn(p) && (
          <del>{cash(p.price)}</del>
        )}
      </p>

      <p>
        Available stock: {p.quantity} {p.unit}
      </p>

      <Notice
        error={a.error}
        success={a.success}
      />

      {canBuy(user) ? (
        <>
          <button
            type="button"
            onClick={() => setOpen(!open)}
          >
            {open ? "Close" : "Request Order"}
          </button>

          {open && (
            <form
              className="stack"
              onSubmit={requestOrder}
            >
              <label className="field">
                Required Quantity

                <input
                  type="number"
                  min="0.001"
                  max={p.quantity}
                  step="0.001"
                  value={qty}
                  onChange={e => setQty(e.target.value)}
                  required
                />
              </label>

              <label className="field">
                Delivery Address

                <textarea
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="Enter your complete address"
                  maxLength={500}
                  required
                />
              </label>

              <p>
                Total Amount:{" "}
                <strong>
                  {cash(Number(qty) * price(p))}
                </strong>
              </p>

              <p className="muted">
                Your order request requires farmer approval.
              </p>

              <button
                type="submit"
                disabled={a.busy || !address.trim()}
              >
                {a.busy
                  ? "Sending request..."
                  : "Send Order Request"}
              </button>

            </form>
          )}
        </>
      ) : !user ? (
        <Link to="/login">
          Login as customer to order
        </Link>
      ) : null}

      {user && p.farmer?._id &&
        p.farmer._id !== user.id && (
          <Link to={`/messages?to=${p.farmer._id}`}>
            Message Farmer
          </Link>
        )}

    </article>
  );
}

function LandMarket(){const {user}=useAuth();const q=useData('/lands');const [search,setSearch]=useState('');const items=q.data.filter(l=>`${l.title} ${l.location}`.toLowerCase().includes(search.toLowerCase()));return <Section title="Agricultural land" subtitle="Explore available land for leasing."><div className="toolbar"><input placeholder="Search land or location" value={search} onChange={e=>setSearch(e.target.value)}/></div><Load query={q}><div className="grid cards">{items.map(l=><LandCard key={l._id} land={l} user={user} reload={q.reload}/>)}</div>{!items.length&&<p>No matching land.</p>}</Load></Section>}
function LandCard({land:l,user,reload}){const [months,setMonths]=useState('6'),[message,setMessage]=useState(''),[open,setOpen]=useState(false);const a=useAction();return <article className="card"><Picture src={l.image} land/><h2>{l.title}</h2><p className="muted">{l.location} · {l.acres} acres</p><p>{l.description}</p><p className="price">{cash(l.rent)} / month</p><p>Owner: {l.owner?.name}</p><Notice error={a.error} success={a.success}/>{user?.role==='farmer'&&l.owner?._id!==user.id&&<><button onClick={()=>setOpen(!open)}>{open?'Close':'Request lease'}</button>{open&&<form className="stack" onSubmit={async e=>{e.preventDefault();if(await a.run(()=>api.post('/leases',{land:l._id,months:Number(months),message}),'Lease request submitted.'))setOpen(false);}}><label className="field">Duration (months)<input type="number" min="1" step="1" required value={months} onChange={e=>setMonths(e.target.value)}/></label><label className="field">Message<textarea value={message} onChange={e=>setMessage(e.target.value)}/></label><button disabled={a.busy}>Submit request</button></form>}</>}{!user&&<Link to="/login">Login to request a lease</Link>}{user&&l.owner?._id!==user.id&&<Link to={`/messages?to=${l.owner?._id}`}>Message landowner</Link>}</article>}
const initialProduct={name:'',category:'Vegetables',description:'',image:'',price:'',quantity:'',unit:'kg',surplus:false,available:true,deal:'none',dealPrice:'',renewDeal:false};
const initialLand={title:'',location:'',acres:'',rent:'',description:'',image:'',available:true};
function Inventory({land=false}){const path=land?'/lands':'/products';const initial=land?initialLand:initialProduct;const q=useData(`${path}/mine`);const [form,setForm]=useState({...initial}),[editing,setEditing]=useState(null),[originalQuantity,setOriginalQuantity]=useState(null),[show,setShow]=useState(false);const a=useAction(q.reload);const set=(k,v)=>setForm(f=>({...f,[k]:v}));const fields=land?[['title','Listing title'],['location','Location'],['acres','Area (acres)','number'],['rent','Monthly rent (INR)','number']]:[['name','Product name'],['category','Category'],['price','Unit price (INR)','number'],['quantity','Quantity','number']];function reset(){setForm({...initial});setEditing(null);setShow(false);}return <div className="stack"><div className="between"><h2>{land?'My land listings':'My products'}</h2><button onClick={()=>{if(show)reset();else setShow(true);}}>{show?'Close form':land?'Add land':'Add product'}</button></div><Notice error={a.error} success={a.success}/>{show&&<form className="card stack" onSubmit={async e=>{e.preventDefault();const body={...form};for(const key of land?['acres','rent']:['price','quantity'])body[key]=Number(body[key]);if(!land){if(editing)body.expectedQuantity=originalQuantity;if(body.deal==='none')delete body.dealPrice;else body.dealPrice=Number(body.dealPrice);}if(await a.run(()=>editing?api.patch(`${path}/${editing}`,body):api.post(path,body)))reset();}}><h3>{editing?'Edit listing':'New listing'}</h3><div className="grid fields">{fields.map(([k,l,t])=><Field key={k} name={k} label={l} type={t} min={k==='quantity'?0:0.01} step="any" value={form[k]} onChange={set}/>)}</div>{!land&&<><div className="grid fields"><Field label="Unit" name="unit" value={form.unit} onChange={set} options={['kg','piece','dozen','bag','litre']}/><Field label="Deal" name="deal" value={form.deal} onChange={set} options={['none','daily','weekly']}/>{form.deal!=='none'&&<Field label="Deal price" name="dealPrice" type="number" min="0.01" step="any" value={form.dealPrice} onChange={set}/>}</div>{form.deal!=='none'&&editing&&<Check label="Restart deal duration" name="renewDeal" value={form.renewDeal} onChange={set}/>}<Check label="Surplus produce" name="surplus" value={form.surplus} onChange={set}/></>}<Field label="Description" name="description" type="textarea" required={false} value={form.description} onChange={set}/><ImageField value={form.image} onChange={set}/><Check label="Available to marketplace" name="available" value={form.available} onChange={set}/><button disabled={a.busy}>Save listing</button></form>}<Load query={q}><div className="grid cards">{q.data.map(d=><article className="card" key={d._id}><Picture src={d.image} land={land}/><h3>{land?d.title:d.name}</h3><p>{land?`${d.acres} acres · ${cash(d.rent)}/month`:`${d.quantity} ${d.unit} · ${cash(d.price)}`}</p><div className="actions"><Status value={d.available?'available':'unavailable'}/>{d.hidden&&<Status value="hidden by admin"/>}{d.leased&&<Status value="leased"/>}{!land&&d.deal!=='none'&&<Status value={dealOn(d)?d.deal+' deal':'deal expired'}/>}</div><div className="actions"><button className="secondary" onClick={()=>{setEditing(d._id);setOriginalQuantity(d.quantity);setForm(Object.fromEntries(Object.keys(initial).map(k=>[k,k==='renewDeal'?false:d[k]??initial[k]])));setShow(true);window.scrollTo({top:0,behavior:'smooth'});}}>Edit</button>{d.available&&<button className="secondary" disabled={a.busy} onClick={()=>a.run(()=>api.delete(`${path}/${d._id}`),'Listing made unavailable.')}>Unlist</button>}</div></article>)}</div></Load></div>}
function Orders() {
  const { user } = useAuth();
  const q = useData("/orders");
  const a = useAction(q.reload);

  const statusLabels = {
    pending: "Pending Farmer Approval",
    confirmed: "Approved",
    rejected: "Rejected",
    shipped: "Shipped",
    delivered: "Delivered",
    cancelled: "Cancelled"
  };

  function updateOrder(id, status) {
    a.run(
      () => api.patch(`/orders/${id}`, {
        status
      }),
      `Order ${statusLabels[status].toLowerCase()} successfully.`
    );
  }

  return (
    <div className="stack">

      <h2>
        {user.role === "farmer"
          ? "Customer Order Requests"
          : user.role === "admin"
          ? "All Orders"
          : "My Order Requests"}
      </h2>

      <Notice
        error={a.error}
        success={a.success}
      />

      <button
        className="secondary"
        onClick={q.reload}
      >
        Refresh Orders
      </button>

      <Load query={q}>

        {q.data.map(order => {

          const isFarmer =
            user.role === "farmer" &&
            order.farmer?._id === user.id;

          const isCustomer =
            ["customer", "business"].includes(user.role) &&
            order.buyer?._id === user.id;

          const isAdmin = user.role === "admin";

          return (
            <article
              className="card"
              key={order._id}
            >

              <div className="between">
                <h3>{order.productName}</h3>

                <span
                  className={`order-status ${order.status}`}
                >
                  {statusLabels[order.status]}
                </span>
              </div>

              <p>
                Customer: {order.buyer?.name}
              </p>

              <p>
                Farmer: {order.farmer?.name}
              </p>

              <p>
                Quantity: {order.quantity} {order.unit}
              </p>

              <p>
                Total: <strong>{cash(order.total)}</strong>
              </p>

              <p>
                Delivery Address: {order.address}
              </p>

              <small>
                Requested: {date(order.createdAt)}
              </small>

              {/* Farmer approval and rejection */}

              {isFarmer && order.status === "pending" && (
                <div className="actions">

                  <button
                    className="approve-button"
                    disabled={a.busy}
                    onClick={() =>
                      updateOrder(order._id, "confirmed")
                    }
                  >
                    Approve Order
                  </button>

                  <button
                    className="reject-button"
                    disabled={a.busy}
                    onClick={() =>
                      updateOrder(order._id, "rejected")
                    }
                  >
                    Reject Order
                  </button>

                </div>
              )}

              {/* Customer can withdraw pending requests */}

              {isCustomer && order.status === "pending" && (
                <>
                  <p className="muted">
                    Waiting for farmer approval.
                  </p>

                  <button
                    className="secondary"
                    disabled={a.busy}
                    onClick={() =>
                      updateOrder(order._id, "cancelled")
                    }
                  >
                    Withdraw Request
                  </button>
                </>
              )}

              {/* Ship approved order */}

              {(isFarmer || isAdmin) &&
                order.status === "confirmed" && (
                  <button
                    disabled={a.busy}
                    onClick={() =>
                      updateOrder(order._id, "shipped")
                    }
                  >
                    Mark as Shipped
                  </button>
                )
              }

              {/* Complete delivery */}

              {(isFarmer || isAdmin) &&
                order.status === "shipped" && (
                  <button
                    disabled={a.busy}
                    onClick={() =>
                      updateOrder(order._id, "delivered")
                    }
                  >
                    Mark as Delivered
                  </button>
                )
              }

            </article>
          );
        })}

      </Load>

    </div>
  );
}
function Leases(){const {user}=useAuth();const q=useData('/leases');const a=useAction(q.reload);return <div className="stack"><h2>Lease requests</h2><Notice error={a.error} success={a.success}/><Load query={q}>{q.data.map(l=><article className="card" key={l._id}><div className="between"><h3>{l.land?.title}</h3><Status value={l.status}/></div><p>{l.land?.location} · {l.months} months</p><p>Farmer: {l.farmer?.name} · Owner: {l.owner?.name}</p><p>{l.message}</p>{l.status==='pending'&&<div className="actions">{(user.role==='admin'||l.owner?._id===user.id?['approved','rejected']:l.farmer?._id===user.id?['withdrawn']:[]).map(s=><button key={s} disabled={a.busy} className="secondary" onClick={()=>a.run(()=>api.patch(`/leases/${l._id}`,{status:s}))}>{s}</button>)}</div>}</article>)}</Load></div>}
function Profile(){const {user,setUser}=useAuth();const [form,setForm]=useState({...user});const a=useAction();const set=(k,v)=>setForm(f=>({...f,[k]:v}));return <Section title="My profile"><form className="card narrow stack" onSubmit={e=>{e.preventDefault();a.run(async()=>setUser((await api.patch('/auth/me',form)).data));}}><Notice error={a.error} success={a.success}/><p>{user.email} · <Status value={user.role}/></p>{[['name','Name'],['phone','Phone'],['location','Location'],['farmName','Farm / business name'],['bio','About you','textarea']].map(([k,l,t])=><Field key={k} label={l} name={k} type={t} required={k==='name'} value={form[k]} onChange={set}/>)}<button disabled={a.busy}>Save profile</button></form></Section>}
function Messages(){const {user}=useAuth();const q=useData('/messages'),contacts=useData('/contacts');const [recipient,setRecipient]=useState(new URLSearchParams(location.search).get('to')||''),[body,setBody]=useState('');const a=useAction(q.reload);return <Section title="Messages" subtitle="Send direct messages to farmers, buyers, landowners and administrators."><form className="card stack" onSubmit={async e=>{e.preventDefault();if(await a.run(()=>api.post('/messages',{recipient,body}),'Message sent.'))setBody('');}}><Notice error={contacts.error||a.error} success={a.success}/><Field label="Recipient" name="recipient" value={recipient} onChange={(k,v)=>setRecipient(v)} options={[{value:'',label:'Choose a recipient'},...contacts.data.map(c=>({value:c._id,label:`${c.name} (${c.role})`}))]}/><Field label="Message" name="body" type="textarea" value={body} onChange={(k,v)=>setBody(v)}/><button disabled={a.busy}>Send message</button></form><div className="between"><h2>Inbox and sent messages</h2><button className="secondary" onClick={q.reload}>Refresh</button></div><Load query={q}><div className="stack">{q.data.map(m=><article className="card" key={m._id}><div className="between"><strong>{m.sender?._id===user.id?'To '+m.recipient?.name:'From '+m.sender?.name}</strong><small>{date(m.createdAt)}</small></div><p>{m.body}</p>{m.sender?._id!==user.id&&<button className="secondary" onClick={()=>{setRecipient(m.sender?._id);window.scrollTo({top:0,behavior:'smooth'});}}>Reply</button>}</article>)}</div></Load></Section>}
function ComplaintCard({c,admin,reload}){const [status,setStatus]=useState(c.status),[response,setResponse]=useState(c.response||'');const a=useAction(reload);return <article className="card"><div className="between"><h3>{c.subject}</h3><Status value={c.status}/></div>{admin&&<p className="muted">From {c.user?.name}</p>}<p>{c.message}</p>{c.response&&<p><strong>Admin response:</strong> {c.response}</p>}{admin&&<form className="stack" onSubmit={e=>{e.preventDefault();a.run(()=>api.patch(`/complaints/${c._id}`,{status,response}));}}><Notice error={a.error} success={a.success}/><Field label="Status" name="status" value={status} onChange={(k,v)=>setStatus(v)} options={['open','in_progress','resolved']}/><Field label="Response" name="response" type="textarea" required={false} value={response} onChange={(k,v)=>setResponse(v)}/><button disabled={a.busy}>Update complaint</button></form>}</article>}
function Complaints(){const {user}=useAuth();const q=useData('/complaints');const [form,setForm]=useState({subject:'',message:''});const a=useAction(q.reload);const set=(k,v)=>setForm(f=>({...f,[k]:v}));return <Section title={user.role==='admin'?'Manage complaints':'Complaints and support'}>{user.role!=='admin'&&<form className="card stack" onSubmit={async e=>{e.preventDefault();if(await a.run(()=>api.post('/complaints',form),'Complaint submitted.'))setForm({subject:'',message:''});}}><Notice error={a.error} success={a.success}/><Field label="Subject" name="subject" value={form.subject} onChange={set}/><Field label="Describe the issue" name="message" type="textarea" value={form.message} onChange={set}/><button disabled={a.busy}>Submit complaint</button></form>}<Load query={q}><div className="stack">{q.data.map(c=><ComplaintCard key={c._id} c={c} admin={user.role==='admin'} reload={q.reload}/>)}</div></Load></Section>}
function AdminList({kind}){const q=useData(`/admin/${kind}`);const a=useAction(q.reload);const users=kind==='users';return <div className="stack"><h2>Manage {kind}</h2><Notice error={a.error} success={a.success}/><Load query={q}>{q.data.map(d=><article className="card between" key={d._id}><div><h3>{d.name||d.title}</h3><p className="muted">{users?`${d.email} · ${d.role}`:`${d.farmer?.name||d.owner?.name} · ${d.quantity??d.acres} ${d.unit||'acres'}`}</p><Status value={users?d.active?'active':'disabled':d.hidden?'hidden':'visible'}/></div>{(!users||d.role!=='admin')&&<button disabled={a.busy} className="secondary" onClick={()=>a.run(()=>api.patch(`/admin/${kind}/${d._id}`,users?{active:!d.active}:{hidden:!d.hidden}))}>{users?d.active?'Disable':'Enable':d.hidden?'Show':'Hide'}</button>}</article>)}</Load></div>}
function Dashboard(){const {user}=useAuth();const tabs=user.role==='admin'?['Users','Products','Land','Orders','Leases']:user.role==='farmer'?['Products','Orders','My land','Leases']:user.role==='landowner'?['My land','Leases']:['Orders'];const [tab,setTab]=useState(tabs[0]);return <Section title={`Welcome, ${user.name}`} subtitle={`${user.role.toUpperCase()} DASHBOARD`}><div className="tabs">{tabs.map(t=><button key={t} className={t===tab?'':'secondary'} onClick={()=>setTab(t)}>{t}</button>)}<Link className="secondary" to="/messages"><MessageCircle size={16}/> Messages</Link><Link className="secondary" to="/complaints">Complaints</Link></div><div key={tab}>{tab==='Orders'?<Orders/>:tab==='Leases'?<Leases/>:user.role==='admin'?<AdminList kind={tab==='Land'?'lands':tab.toLowerCase()}/>:<Inventory land={tab==='My land'}/>}</div></Section>}
