import { assertInInjectionContext, type Injector, type Signal } from '@angular/core';
import type {
    AnyRouter,
    RegisteredRouter,
    ResolveUseSearch,
    StrictOrFrom,
    ThrowConstraint,
    ThrowOrOptional,
    UseSearchResult,
} from '@tanstack/router-core';
import { match } from './match';

export interface SearchBaseOptions<
    TRouter extends AnyRouter,
    TFrom,
    TStrict extends boolean,
    TThrow extends boolean,
    TSelected,
> {
    select?: (state: ResolveUseSearch<TRouter, TFrom, TStrict>) => TSelected;
    shouldThrow?: TThrow;
    injector?: Injector;
}

export type SearchOptions<
    TRouter extends AnyRouter,
    TFrom,
    TStrict extends boolean,
    TThrow extends boolean,
    TSelected,
> = StrictOrFrom<TRouter, TFrom, TStrict> & SearchBaseOptions<TRouter, TFrom, TStrict, TThrow, TSelected>;

export type SearchRoute<out TFrom> = <TRouter extends AnyRouter = RegisteredRouter, TSelected = unknown>(
    opts?: SearchBaseOptions<TRouter, TFrom, /* TStrict */ true, /* TThrow */ true, TSelected>,
) => Signal<UseSearchResult<TRouter, TFrom, true, TSelected>>;

export function search<
    TRouter extends AnyRouter = RegisteredRouter,
    const TFrom extends string | undefined = undefined,
    TStrict extends boolean = true,
    TThrow extends boolean = true,
    TSelected = unknown,
>(
    opts: SearchOptions<TRouter, TFrom, TStrict, ThrowConstraint<TStrict, TThrow>, TSelected>,
): Signal<ThrowOrOptional<UseSearchResult<TRouter, TFrom, TStrict, TSelected>, TThrow>> {
    !opts.injector && assertInInjectionContext(search);

    return match({
        from: opts.from!,
        strict: opts.strict,
        shouldThrow: opts.shouldThrow,
        injector: opts.injector,
        select: (match) => (opts.select ? opts.select(match.search) : match.search),
    }) as Signal<ThrowOrOptional<UseSearchResult<TRouter, TFrom, TStrict, TSelected>, TThrow>>;
}
