import React from 'react';
import { Search } from 'lucide-react';

const SearchBar = ({
  value,
  onChange,
  placeholder = 'Search...',
  onSearch,
  className = '',
}) => {
  const handleSubmit = (e) => {
    e.preventDefault();
    if (onSearch) onSearch(value);
  };

  return (
    <form onSubmit={handleSubmit} className={`relative flex items-center ${className}`}>
      <div className="absolute left-3.5 pointer-events-none text-content-muted">
        <Search size={18} />
      </div>
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full bg-input border border-edge-input focus:border-transparent focus:ring-2 focus:ring-[var(--accent-primary)] rounded-lg pl-11 pr-4 py-2 text-sm text-content placeholder-content-muted focus:outline-none transition-all duration-200"
      />
    </form>
  );
};

export default SearchBar;
