import { assertInInjectionContext, Injector } from '@angular/core';
import type {
    AnyRouter,
    RegisteredRouter,
    ResolveUseLoaderDeps,
    StrictOrFrom,
    UseLoaderDepsResult,
} from '@tanstack/router-core';
import { match } from './match';

export interface LoaderDepsBaseOptions<TRouter extends AnyRouter, TFrom, TSelected> {
    select?: (deps: ResolveUseLoaderDeps<TRouter, TFrom>) => TSelected;
    injector?: Injector;
}

export type LoaderDepsOptions<TRouter extends AnyRouter, TFrom extends string | undefined, TSelected> = StrictOrFrom<
    TRouter,
    TFrom
> &
    LoaderDepsBaseOptions<TRouter, TFrom, TSelected>;

export type LoaderDepsRoute<out TId> = <TRouter extends AnyRouter = RegisteredRouter, TSelected = unknown>(
    opts?: LoaderDepsBaseOptions<TRouter, TId, TSelected>,
) => UseLoaderDepsResult<TRouter, TId, TSelected>;

export function loaderDeps<
    TRouter extends AnyRouter = RegisteredRouter,
    const TFrom extends string | undefined = undefined,
    TSelected = unknown,
>(opts: LoaderDepsOptions<TRouter, TFrom, TSelected>): UseLoaderDepsResult<TRouter, TFrom, TSelected> {
    const { select, injector, ...rest } = opts;

    !injector && assertInInjectionContext(loaderDeps);

    return match({
        ...rest,
        injector,
        select: (s) => (select ? select(s.loaderDeps) : s.loaderDeps),
    }) as UseLoaderDepsResult<TRouter, TFrom, TSelected>;
}
