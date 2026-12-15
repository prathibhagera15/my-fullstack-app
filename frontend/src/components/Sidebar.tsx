function Sidebar() {
  return (
    <aside className="w-60 min-h-screen bg-[#172B4D] text-white p-4">
      {/* Sidebar Heading */}
      <h3 className="text-xs font-semibold text-gray-400 mb-5">MAIN MENU</h3>

      {/* Navigation Menu */}
      <nav className="flex flex-col gap-2">
        <button className="w-full text-left px-4 py-3 rounded-lg bg-blue-600 font-medium">
          Dashboard
        </button>

        <button className="w-full text-left px-4 py-3 rounded-lg hover:bg-[#31527D]">
          Users
        </button>

        <button className="w-full text-left px-4 py-3 rounded-lg hover:bg-[#31527D]">
          Add User
        </button>

        <button className="w-full text-left px-4 py-3 rounded-lg hover:bg-[#31527D]">
          Settings
        </button>
      </nav>
    </aside>
  );
}

export default Sidebar;
