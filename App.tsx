import React, { useState, useMemo } from 'react';
import { ImageFile, Product, IdentifiedProduct, Accessory, SearchType, DisplayProduct } from './types';
import { identifyProduct, findAccessories, findReplenishables } from './services/geminiService';
import ImageUploader from './components/ImageUploader';
import LoadingSpinner from './components/LoadingSpinner';
import ResultsDisplay from './components/ResultsDisplay';
import { BoxIcon, UserIcon, PlusIcon, SearchIcon, SparklesIcon, RecycleIcon, HomeIcon, LoginIcon, LogoutIcon } from './components/icons';

// --- MOCK DATA ---
const MOCK_USER = { id: 'user123', name: 'Alex' };
const MOCK_PRODUCTS: Product[] = [
  {
    id: '1',
    name: 'Kärcher WD 4 Wet & Dry Vacuum',
    category: 'Home Appliance',
    dateAdded: new Date(Date.now() - 86400000 * 5).toISOString(),
    imageUrl: 'https://media.screwfix.com/is/image/ae235/4930X_P?$p$',
  },
  {
    id: '2',
    name: 'Apple iPhone 14 Pro',
    category: 'Electronics',
    dateAdded: new Date(Date.now() - 86400000 * 2).toISOString(),
    imageUrl: 'https://store.storeimages.cdn-apple.com/4668/as-images.apple.com/is/iphone-14-pro-finish-select-202209-6-1inch-deeppurple?wid=5120&hei=2880&fmt=p-jpg&qlt=80&.v=166370384',
  }
];

// --- UI COMPONENTS ---

const Sidebar = ({ onNavigate, currentView } : { onNavigate: (view: 'home' | 'profile') => void, currentView: string }) => (
    <aside className="w-full md:w-64 bg-slate-800 p-4 md:p-6 flex-shrink-0 border-b-2 md:border-b-0 md:border-r-2 border-slate-700/50">
        <h1 className="text-2xl font-bold text-white mb-8 text-center md:text-left">AWEBO</h1>
        <nav className="space-y-2">
            <button onClick={() => onNavigate('home')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-md font-semibold transition-colors ${currentView === 'home' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-700/50'}`}>
                <HomeIcon className="w-6 h-6" /> Home
            </button>
            <button onClick={() => onNavigate('profile')} className={`w-full flex items-center gap-3 px-4 py-3 rounded-md font-semibold transition-colors ${currentView === 'profile' ? 'bg-sky-600 text-white' : 'text-slate-300 hover:bg-slate-700/50'}`}>
                <UserIcon className="w-6 h-6" /> My Profile
            </button>
        </nav>
    </aside>
);

const Header = ({ user, onLogin, onLogout }: { user: {name: string} | null, onLogin: () => void, onLogout: () => void }) => (
    <header className="flex justify-end items-center p-2 mb-4">
        {user ? (
            <div className="flex items-center gap-4">
                <span className="text-slate-300">Welcome, {user.name}!</span>
                <button onClick={onLogout} className="flex items-center gap-2 text-sm bg-slate-600 hover:bg-slate-500 transition-colors px-3 py-2 rounded-md font-semibold">
                    <LogoutIcon className="w-4 h-4" /> Logout
                </button>
            </div>
        ) : (
             <button onClick={onLogin} className="flex items-center gap-2 text-sm bg-sky-600 hover:bg-sky-500 transition-colors px-3 py-2 rounded-md font-semibold">
                <LoginIcon className="w-4 h-4" /> Login
            </button>
        )}
    </header>
);

const HomePage = ({ onFind, onProductAdded, user }: { onFind: (product: DisplayProduct, type: SearchType) => void, onProductAdded: (product: Omit<Product, 'id'|'dateAdded'>) => void, user: {name: string} | null }) => {
    const [image, setImage] = useState<ImageFile | null>(null);
    const [identifiedProduct, setIdentifiedProduct] = useState<IdentifiedProduct | null>(null);
    const [productName, setProductName] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const resetState = () => {
        setImage(null);
        setIdentifiedProduct(null);
        setProductName('');
        setIsLoading(false);
        setError(null);
    };

    const handleIdentify = async () => {
        if (!image) return;
        setIsLoading(true);
        setError(null);
        try {
            const result = await identifyProduct(image);
            setIdentifiedProduct(result);
            setProductName(result.productName);
        } catch (err: any) {
            setError(err.message || 'An unexpected error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleSave = () => {
        if (productName && identifiedProduct && image) {
            onProductAdded({
                name: productName,
                category: identifiedProduct.category,
                imageUrl: image.previewUrl,
            });
            resetState();
        }
    };

    if (isLoading) {
        return <div className="flex justify-center items-center h-96"><LoadingSpinner text="Identifying product..." /></div>;
    }

    if (error) {
         return (
            <div className="text-center p-4 bg-red-900/50 border border-red-700 rounded-lg max-w-lg mx-auto">
                <p className="font-semibold">Error</p>
                <p className="text-sm text-red-300">{error}</p>
                <button onClick={resetState} className="mt-4 px-4 py-2 bg-slate-600 hover:bg-slate-500 rounded-md text-sm font-semibold">
                    Try Again
                </button>
            </div>
        );
    }
    
    if (identifiedProduct && image) {
        const displayProduct = { name: productName, imageUrl: image.previewUrl };
        return (
            <div className="w-full max-w-2xl mx-auto space-y-4 animate-fade-in">
                <h2 className="text-2xl font-bold text-center">Product Identified!</h2>
                <div className="bg-slate-800/50 p-4 rounded-lg border border-slate-700">
                    <div className="flex items-start gap-4">
                        <img src={image.previewUrl} alt="Product" className="w-24 h-24 object-contain rounded-lg bg-slate-700 p-2" />
                        <div className="flex-grow">
                             <label htmlFor="productName" className="block text-sm font-medium text-slate-400 mb-1">Product Name</label>
                            <input 
                                id="productName"
                                type="text"
                                value={productName}
                                onChange={(e) => setProductName(e.target.value)}
                                className="w-full bg-slate-800 border border-slate-600 rounded-md px-3 py-2 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                            />
                             <p className="text-sm text-slate-400 mt-2">Category: <span className="font-semibold text-slate-200">{identifiedProduct.category}</span></p>
                        </div>
                    </div>
                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                         <button onClick={() => onFind(displayProduct, 'Accessories')} className="flex-1 flex items-center justify-center gap-2 text-sm bg-sky-600 hover:bg-sky-500 transition-colors px-3 py-3 rounded-md font-semibold">
                            <SparklesIcon className="w-5 h-5" /> Find Accessories
                        </button>
                        <button onClick={() => onFind(displayProduct, 'Replenishables')} className="flex-1 flex items-center justify-center gap-2 text-sm bg-green-600 hover:bg-green-500 transition-colors px-3 py-3 rounded-md font-semibold">
                            <RecycleIcon className="w-5 h-5" /> Find Supplies
                        </button>
                    </div>
                </div>
                 <div className="flex gap-2">
                    <button onClick={resetState} className="flex-1 bg-slate-600 hover:bg-slate-500 transition-colors py-3 rounded-md font-bold">Start Over</button>
                     {user && (
                         <button onClick={handleSave} className="flex-1 bg-indigo-600 hover:bg-indigo-500 transition-colors py-3 rounded-md font-bold">Save to My Library</button>
                     )}
                 </div>
                 {!user && <p className="text-center text-sm text-slate-400">Log in to save this product to your library.</p>}
            </div>
        );
    }

    return (
        <div className="w-full max-w-lg mx-auto space-y-6 animate-fade-in">
            <header className="text-center">
                <h2 className="text-3xl font-bold">Find Accessories for Anything</h2>
                <p className="text-slate-400 mt-1">Upload a photo to identify a product and find what you need.</p>
            </header>
            <ImageUploader onImageUploaded={setImage} disabled={false} />
            <button onClick={handleIdentify} disabled={!image} className="w-full bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-colors py-3 rounded-md font-bold text-lg">
                Identify Product
            </button>
        </div>
    );
};

const ProductCard = ({ product, onFind }: { product: Product, onFind: (product: Product, type: SearchType) => void }) => (
    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4 flex flex-col justify-between animate-fade-in">
        <div className="flex items-start gap-4">
            <img src={product.imageUrl} alt={product.name} className="w-20 h-20 object-contain rounded-md bg-white p-1 flex-shrink-0" />
            <div>
                <span className="text-xs bg-slate-700 text-slate-300 px-2 py-1 rounded-full">{product.category}</span>
                <h3 className="font-bold text-lg mt-2">{product.name}</h3>
                <p className="text-xs text-slate-400 mt-1">Added: {new Date(product.dateAdded).toLocaleDateString()}</p>
            </div>
        </div>
        <div className="mt-4 flex gap-2">
            <button onClick={() => onFind(product, 'Accessories')} className="flex-1 flex items-center justify-center gap-2 text-sm bg-sky-600 hover:bg-sky-500 transition-colors px-3 py-2 rounded-md font-semibold">
                <SparklesIcon className="w-4 h-4" /> Accessories
            </button>
            <button onClick={() => onFind(product, 'Replenishables')} className="flex-1 flex items-center justify-center gap-2 text-sm bg-green-600 hover:bg-green-500 transition-colors px-3 py-2 rounded-md font-semibold">
                <RecycleIcon className="w-4 h-4" /> Supplies
            </button>
        </div>
    </div>
);

const ProductLibrary = ({ products, onFind }: { products: Product[], onFind: (product: Product, type: SearchType) => void }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const filteredProducts = useMemo(() => 
        products.filter(p => p.name.toLowerCase().includes(searchTerm.toLowerCase())),
        [products, searchTerm]
    );

    return (
        <div className="animate-fade-in">
            <header className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
                <h2 className="text-3xl font-bold">My Products ({products.length})</h2>
                <div className="relative flex-grow sm:flex-grow-0">
                    <SearchIcon className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input 
                        type="text" 
                        placeholder="Search products..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-600 rounded-md pl-10 pr-3 py-2 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                </div>
            </header>
            {filteredProducts.length > 0 ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredProducts.map(p => <ProductCard key={p.id} product={p} onFind={onFind} />)}
                </div>
            ) : (
                <div className="text-center py-16 border-2 border-dashed border-slate-700 rounded-lg">
                    <BoxIcon className="w-16 h-16 text-slate-600 mx-auto mb-4" />
                    <h3 className="text-xl font-semibold text-slate-300">Your library is empty</h3>
                    <p className="text-slate-500">Go to the Home page to identify and save a new product.</p>
                </div>
            )}
        </div>
    );
};

// --- MAIN APP ---
const App: React.FC = () => {
    type View = 'home' | 'profile' | 'results';
    const [view, setView] = useState<View>('home');
    const [originView, setOriginView] = useState<View>('home');
    const [user, setUser] = useState<{name: string} | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    
    // State for the current accessory search session
    const [sessionProduct, setSessionProduct] = useState<DisplayProduct | null>(null);
    const [sessionResults, setSessionResults] = useState<Accessory[] | null>(null);
    const [sessionSearchType, setSessionSearchType] = useState<SearchType | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const handleLogin = () => {
        setUser(MOCK_USER);
        setProducts(MOCK_PRODUCTS);
    };
    const handleLogout = () => {
        setUser(null);
        setProducts([]);
        setView('home'); // Go to home on logout
    };

    const handleNavigate = (targetView: 'home' | 'profile') => {
        if (targetView === 'profile' && !user) {
            alert('Please log in to view your profile.');
            return;
        }
        setView(targetView);
    }

    const handleProductAdded = (newProductData: Omit<Product, 'id' | 'dateAdded'>) => {
        if (!user) {
            alert("Please log in to save products.");
            return;
        }
        const newProduct: Product = {
            ...newProductData,
            id: new Date().getTime().toString(),
            dateAdded: new Date().toISOString()
        };
        setProducts(prev => [newProduct, ...prev]);
        alert(`"${newProduct.name}" has been saved to your library!`);
    };

    const handleFind = async (product: DisplayProduct, type: SearchType) => {
        setOriginView(view); // Save where we came from
        setSessionProduct(product);
        setSessionSearchType(type);
        setView('results');
        setIsLoading(true);
        setError(null);
        setSessionResults(null);
        try {
            const findFunction = type === 'Accessories' ? findAccessories : findReplenishables;
            const results = await findFunction(product.name);
            setSessionResults(results);
        } catch (err: any) {
            setError(err.message || 'An unexpected error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const renderContent = () => {
        switch(view) {
            case 'home':
                return <HomePage onFind={handleFind} onProductAdded={handleProductAdded} user={user} />;
            case 'profile':
                 return user ? <ProductLibrary products={products} onFind={handleFind} /> : <div className="text-center p-8"><p>Please log in to see your profile and saved products.</p></div>;
            case 'results':
                if (isLoading) return <LoadingSpinner text={`Finding ${sessionSearchType}...`} />;
                if (error) return <div className="text-red-400 text-center bg-red-900/50 p-4 rounded-lg">{error}</div>;
                if (sessionProduct && sessionSearchType && sessionResults) {
                    const backText = originView === 'profile' ? 'Back to My Products' : 'Back to Home';
                    return <ResultsDisplay product={sessionProduct} searchType={sessionSearchType} results={sessionResults} onBack={() => setView(originView)} backButtonText={backText} />;
                }
                return null; // Should not happen
            default:
                return <HomePage onFind={handleFind} onProductAdded={handleProductAdded} user={user} />;
        }
    };

    return (
        <div className="flex flex-col md:flex-row min-h-screen bg-slate-900">
            <Sidebar onNavigate={handleNavigate} currentView={view} />
            <main className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col">
                <Header user={user} onLogin={handleLogin} onLogout={handleLogout} />
                <div className="flex-grow">
                  {renderContent()}
                </div>
            </main>
        </div>
    );
};

export default App;