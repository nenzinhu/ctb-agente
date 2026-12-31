'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import Icone, { type NomeIcone } from './ui/Icone';

export interface ItemNav {
  href: string;
  label: string;
  /** Shorter label for phones */
  curto: string;
  icone: NomeIcone;
  /** Other paths that belong to this section */
  tambem?: string[];
  /** Highlighted tab (gold accent), for the section the app promotes */
  destaque?: boolean;
}

function ativo(item: ItemNav, pathname: string): boolean {
  if (item.href === '/') return pathname === '/' || (item.tambem ?? []).some((p) => pathname.startsWith(p));
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

/**
 * Section tabs in the header's second strip. On phones the strip scrolls
 * sideways, so the current section is kept in view.
 */
export default function NavTabs({ itens }: { itens: ItemNav[] }) {
  const pathname = usePathname() ?? '/';
  const listaRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const lista = listaRef.current;
    const atual = lista?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!lista || !atual || lista.scrollWidth <= lista.clientWidth) return;
    lista.scrollLeft = atual.offsetLeft - (lista.clientWidth - atual.offsetWidth) / 2;
  }, [pathname]);

  return (
    <nav aria-label="Navegação principal">
      <ul ref={listaRef} className="nav-tabs nav-tabs-compact">
        {itens.map((item) => (
          <li key={item.href} className="shrink-0">
            <Link
              href={item.href}
              aria-label={item.label}
              title={item.label}
              aria-current={ativo(item, pathname) ? 'page' : undefined}
              className={item.destaque ? 'nav-tab nav-tab-destaque' : 'nav-tab'}
            >
              <Icone nome={item.icone} tamanho={16} className="shrink-0" />
              <span>{item.curto}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
