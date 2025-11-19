import { useSelector } from 'react-redux';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { FiLogOut } from 'react-icons/fi';
import { authService } from '@/services/authService';

export default function Header({ userLocation }) {
  const router = useRouter();
  const { user } = useSelector((state) => state.auth);
  
  // Get user's name initials
  const getNameInitials = () => {
    if (!user?.email) return 'G'; // Default to 'G' for Guest if no email
    return user.email[0].toUpperCase();
  };

  // Get dashboard link based on user role
  const getDashboardLink = () => {
    if (!user?.role) return '/login'; // If no role, redirect to login
    
    switch (user.role.toLowerCase()) {
      case 'admin':
        return '/admin/dashboard';
      case 'restaurant_manager':
      case 'manager':
        return '/resmanager/listings';
      case 'customer':
        return '/dashboard';
      default:
        return '/login';
    }
  };

  const handleLogout = () => {
    authService.logout();
    router.push('/login');
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b bg-white shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          <div className="flex items-center gap-4">
            <Link href="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
              <div className="bg-blue-500 rounded-full w-4 h-4" />
              <span className="font-semibold text-xl text-gray-900">BookTable</span>
            </Link>
            {/* <div className="text-gray-600 flex items-center gap-1 text-sm cursor-pointer hover:text-gray-900 transition-colors">
              <FaLocationDot />
              <span>{userLocation ? 'Your location' : 'San Jose'}</span>
            </div> */}
          </div>
          <div className="flex items-center gap-4">
            {user ? (
              <>
                <Link href={getDashboardLink()} className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors">
                  <div className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center text-sm font-semibold cursor-pointer hover:bg-blue-600 transition-colors">
                    {getNameInitials()}
                  </div>
                </Link>
                <button
                  onClick={handleLogout}
                  className="group relative flex items-center justify-center w-8 h-8 text-gray-600 hover:text-red-600 transition-colors rounded-md"
                  title="Logout"
                >
                  <FiLogOut className="text-xl" />
                  <span className="absolute left-full ml-2 px-2 py-1 bg-gray-900 text-white text-sm rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                    Logout
                  </span>
                </button>
              </>
            ) : (
              <Link 
                href="/login"
                className="text-gray-600 hover:text-gray-900 transition-colors px-3 py-2 rounded-md text-sm font-medium"
              >
                Login
              </Link>
            )}
          </div>
        </div>
      </div>
    </header>
  );
} 