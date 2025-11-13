import React, { useState } from 'react';
import { DisplayProduct, Accessory, SearchType } from '../types';
import { createAmazonLink, findSpecificItem } from '../services/geminiService';
import { AmazonIcon, ChevronLeftIcon, SparklesIcon, RecycleIcon, SearchIcon } from './icons';
import LoadingSpinner from './LoadingSpinner';


interface ResultsDisplayProps {
  product: DisplayProduct;
  searchType: SearchType;
  results: Accessory[];
  onBack: () => void;
  backButtonText: string;
}

const AccessoryCard: React.FC<{ accessory: Accessory }> = ({ accessory }) => {
    const amazonLink = createAmazonLink(accessory.searchTerm);
    return (
        <a 
            href={amazonLink}
            target="_blank"
            rel="noopener noreferrer"
            className="block p-4 bg-slate-700/50 rounded-lg transition-transform transform hover:-translate-y-1 hover:shadow-lg hover:shadow-sky-500/20 border border-slate-700"
        >
            <div className="flex items-center justify-between">
                <div>
                    <h4 className="font-semibold text-slate-100">{accessory.name}</h4>
                    <p className="text-sm text-slate-400 mt-1 italic">"{accessory.searchTerm}"</p>
                </div>
                <AmazonIcon className="w-6 h-6 text-slate-300" />
            </div>
        </a>
    );
};


const ResultsDisplay: React.FC<ResultsDisplayProps> = ({ product, searchType, results, onBack, backButtonText }) => {
  const icon = searchType === 'Accessories' 
    ? <SparklesIcon className="w-6 h-6 text-sky-400" /> 
    : <RecycleIcon className="w-6 h-6 text-green-400" />;

  const [searchTerm, setSearchTerm] = useState('');
  const [dynamicResults, setDynamicResults] = useState<Accessory[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  
  const handleSearch = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!searchTerm.trim()) return;

      setIsSearching(true);
      setSearchError(null);
      setDynamicResults(null);

      try {
          const newResults = await findSpecificItem(product.name, searchTerm, searchType);
          setDynamicResults(newResults);
      } catch (err: any) {
          setSearchError(err.message || 'Failed to fetch results.');
      } finally {
          setIsSearching(false);
      }
  };

  return (
    <div className="w-full space-y-8 animate-fade-in">
        <header>
            <button onClick={onBack} className="flex items-center gap-2 text-sm text-slate-400 hover:text-sky-400 mb-4 transition-colors">
                <ChevronLeftIcon className="w-4 h-4" />
                {backButtonText}
            </button>
             <div className="flex items-start gap-4">
                <img src={product.imageUrl} alt={product.name} className="w-20 h-20 object-contain rounded-lg bg-slate-700 p-1" />
                <div>
                    <div className="flex items-center gap-3">
                        {icon}
                        <h2 className="text-2xl md:text-3xl font-bold text-white">{searchType}</h2>
                    </div>
                    <p className="text-slate-300 mt-1">For: {product.name}</p>
                </div>
            </div>
        </header>
        
        <div>
            <h3 className="text-lg font-semibold text-slate-300 mb-3">Suggested {searchType}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {results.map((acc, index) => (
                    <AccessoryCard key={index} accessory={acc} />
                ))}
            </div>
        </div>

        <div className="border-t-2 border-slate-700 pt-8 space-y-4">
            <h3 className="text-lg font-semibold text-slate-300">Can't find what you're looking for?</h3>
             <form onSubmit={handleSearch} className="flex gap-2">
                <div className="relative flex-grow">
                    <SearchIcon className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input 
                        type="text" 
                        placeholder={`Search for specific ${searchType.toLowerCase()}...`}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-600 rounded-md pl-10 pr-3 py-2 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    />
                </div>
                <button type="submit" disabled={isSearching || !searchTerm.trim()} className="flex-shrink-0 bg-sky-600 hover:bg-sky-500 disabled:bg-slate-700 disabled:cursor-not-allowed transition-colors px-4 py-2 rounded-md font-bold">
                   {isSearching ? '...' : 'Search'}
                </button>
            </form>

            {isSearching && <LoadingSpinner text="Searching..." />}
            {searchError && <p className="text-center text-red-400 bg-red-900/50 p-3 rounded-md">{searchError}</p>}
            {dynamicResults && (
                <div>
                    <h4 className="text-md font-semibold text-slate-300 mb-3 mt-6">Your Search Results:</h4>
                    {dynamicResults.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {dynamicResults.map((acc, index) => (
                                <AccessoryCard key={`dyn-${index}`} accessory={acc} />
                            ))}
                        </div>
                    ) : (
                         <p className="text-center text-slate-400 bg-slate-800 p-4 rounded-md">No specific results found for "{searchTerm}".</p>
                    )}
                </div>
            )}
        </div>
    </div>
  );
};

export default ResultsDisplay;