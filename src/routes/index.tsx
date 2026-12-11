import { createFileRoute } from '@tanstack/react-router';
import { Dashboard } from '@/components/lam/dashboard';
import { moduleSearch, pageHead } from '@/lib/lam-search';
import type { FilterState } from '@/components/lam/shared';
export const Route = createFileRoute('/')({
 validateSearch: moduleSearch,
 head:()=>pageHead('Dashboard','Centro de control de automatizaciones locales.'),
 component: Page,
});
function Page() {const search=Route.useSearch();const navigate=Route.useNavigate();return <Dashboard search={search} change={(value:FilterState)=>{void navigate({to:'.',search:prev=>({...prev,...value})});}}/>;}
