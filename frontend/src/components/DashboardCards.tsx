function DashboardCards() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-6">
      {/* Total Users */}
      <div className="bg-white p-5 rounded-xl shadow-sm border">
        <p className="text-gray-500 text-sm">Total Users</p>
        <h2 className="text-3xl font-bold text-blue-600 mt-2">120</h2>
      </div>

      {/* Active Users */}
      <div className="bg-white p-5 rounded-xl shadow-sm border">
        <p className="text-gray-500 text-sm">Active Users</p>
        <h2 className="text-3xl font-bold text-green-600 mt-2">95</h2>
      </div>

      {/* New Users */}
      <div className="bg-white p-5 rounded-xl shadow-sm border">
        <p className="text-gray-500 text-sm">New Users</p>
        <h2 className="text-3xl font-bold text-orange-600 mt-2">15</h2>
      </div>

      {/* Inactive Users */}
      <div className="bg-white p-5 rounded-xl shadow-sm border">
        <p className="text-gray-500 text-sm">Inactive Users</p>
        <h2 className="text-3xl font-bold text-purple-600 mt-2">10</h2>
      </div>
    </div>
  );
}

export default DashboardCards;
