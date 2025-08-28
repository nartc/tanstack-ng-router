import type { Injector, Signal } from '@angular/core';
import type { AnyRouter, RegisteredRouter, RouterState } from '@tanstack/router-core';
import { routerState } from './router-state';

export interface LocationBaseOptions<TRouter extends AnyRouter, TSelected> {
    select?: (state: RouterState<TRouter['routeTree']>['location']) => TSelected;
    injector?: Injector;
}

export type LocationResult<TRouter extends AnyRouter, TSelected> = unknown extends TSelected
    ? RouterState<TRouter['routeTree']>['location']
    : TSelected;

export function location<TRouter extends AnyRouter = RegisteredRouter, TSelected = unknown>(
    opts?: LocationBaseOptions<TRouter, TSelected>,
): Signal<LocationResult<TRouter, TSelected>> {
    return routerState({
        select: (state) => (opts?.select ? opts.select(state.location) : state.location),
    }) as Signal<LocationResult<TRouter, TSelected>>;
}
