function Header() {
  return (
    <header className="h-16 bg-[#172B4D] text-white flex items-center justify-between px-6 shadow-md">
      {/* Application logo and name */}
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 bg-white text-[#172B4D] rounded-lg flex items-center justify-center font-bold">
          G
        </div>

        <h2 className="text-xl font-bold">GharApp</h2>
      </div>

      {/* Application description */}
      <div className="hidden md:block text-sm text-gray-200">
        User Management System
      </div>

      {/* Admin profile */}
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 bg-blue-500 rounded-full flex items-center justify-center font-semibold">
          A
        </div>

        <span className="text-sm font-medium">Admin</span>
      </div>
    </header>
  );
}

export default Header;
