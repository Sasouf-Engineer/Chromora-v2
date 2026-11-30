import { Routes } from '@angular/router';
import { LandingPage } from './components/landing-page/landing-page';
import { Homepage } from './components/homepage/homepage';
import { ActivateAccount } from './components/activate-account/activate-account';
import { ForgotPassword } from './components/forgot-password/forgot-password';
import { ResetPassword } from './components/reset-password/reset-password';
import { AuthGuard } from './guards/auth.guard';
import { loadingGuard } from './guards/loading.guard';
import { ShopTheLook } from './components/shop-the-look/shop-the-look';
import { SavedLooks } from './components/saved-looks/saved-looks';
import { AdminPanel } from './components/admin-panel/admin-panel';
import { BrandPortal } from './components/brand-portal/brand-portal';
import { Community } from './components/community/community';

export const routes: Routes = [
    { path: "", component: LandingPage },
    {
        path: "home",
        component: Homepage,
        canActivate: [AuthGuard],
        canDeactivate: [loadingGuard]
    },
    {
        path: "shop-the-look",
        component: ShopTheLook,
        canActivate: [AuthGuard]
    },
    {
        path: "saved-looks",
        component: SavedLooks,
        canActivate: [AuthGuard]
    },
    {
        path: "admin",
        component: AdminPanel,
        canActivate: [AuthGuard]
    },
    { path: "community", component: Community },
    { path: "brand-portal", component: BrandPortal },
    { path: "validate", component: ActivateAccount },
    { path: "reset-password", component: ForgotPassword },
    { path: "renew-password", component: ResetPassword },
    { path: "login", redirectTo: "", pathMatch: "full" }
];
