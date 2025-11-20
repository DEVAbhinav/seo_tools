"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const navigation = [
  { name: "Keyword Research", href: "/", icon: "🔍" },
  { name: "Domains", href: "/domains", icon: "🌐" },
  { name: "Rankings", href: "/rankings", icon: "📊" },
];

export default function Navigation() {
  const pathname = usePathname();

  return (
    <nav className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col">
      <div className="p-6 border-b border-slate-800">
        <h1 className="text-xl font-bold text-white">SEO Tools</h1>
        <p className="text-xs text-slate-400 mt-1">Dashboard</p>
      </div>

      <div className="flex-1 p-4">
        <ul className="space-y-2">
          {navigation.map((item) => {
            const isActive = pathname === item.href || 
              (item.href !== "/" && pathname.startsWith(item.href));
            
            return (
              <li key={item.name}>
                <Link
                  href={item.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? "bg-blue-600 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span>{item.name}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="p-4 border-t border-slate-800">
        <div className="text-xs text-slate-500">
          <div className="mb-1">$0/month operational cost</div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 bg-green-500 rounded-full"></span>
            <span>All systems operational</span>
          </div>
        </div>
      </div>
    </nav>
  );
}
