import { ChevronRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { NavItem } from "@/types/blocks/base";

export default function Crumb({ items }: { items: NavItem[] }) {
  return (
    <nav className="flex min-w-0 flex-wrap items-center gap-y-1 text-sm text-muted-foreground">
      {items.map((item, index) => {
        const isActive = item.is_active;
        return (
          <div key={index} className="flex min-w-0 items-center">
            {item.url?.startsWith('#') || item.url?.startsWith('http') ? (
              <a
                href={item.url || ""}
                className={`min-w-0 break-words transition-colors hover:text-foreground [overflow-wrap:anywhere] ${
                  isActive ? "text-primary font-medium hover:text-primary" : ""
                }`}
              >
                {item.title}
              </a>
            ) : (
              <Link
                href={(item.url || "") as any}
                className={`min-w-0 break-words transition-colors hover:text-foreground [overflow-wrap:anywhere] ${
                  isActive ? "text-primary font-medium hover:text-primary" : ""
                }`}
              >
                {item.title}
              </Link>
            )}

            {!isActive && (
              <ChevronRight className="mx-2 h-4 w-4 shrink-0 text-muted-foreground/40" />
            )}
          </div>
        );
      })}
    </nav>
  );
}
