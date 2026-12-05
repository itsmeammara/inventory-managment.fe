import React from 'react';

const ReportFilters = ({ search, setSearch, statusFilter, setStatusFilter }) => (
  <div className="flex flex-col md:flex-row md:items-center md:space-x-4 mb-2">
    <input
      type="text"
      placeholder="Search by Oracle #, Tag, Model, Type, Serial..."
      value={search}
      onChange={e => setSearch(e.target.value)}
      className="w-full md:w-1/2 px-4 py-3 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition duration-200 text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 placeholder-slate-400 dark:placeholder-slate-400 font-medium text-sm"
    />
    <select
      value={statusFilter}
      onChange={e => setStatusFilter(e.target.value)}
      className="w-full md:w-1/4 mt-4 md:mt-0 px-4 py-3 border border-slate-300 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-emerald-500/40 focus:border-emerald-500 transition duration-200 text-slate-900 dark:text-slate-100 bg-white dark:bg-slate-800 font-medium text-sm"
    >
      <option className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">All Status</option>
      <option className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">New</option>
      <option className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Assigned</option>
      <option className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Damaged</option>
      <option className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Under Repair</option>
      <option className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Used</option>
      <option className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Buyback</option>
      <option className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100">Auctioned</option>
    </select>
  </div>
);

export default ReportFilters;
