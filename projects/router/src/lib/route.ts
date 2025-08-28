import { InjectionToken, runInInjectionContext, type Provider, type Type } from '@angular/core';
import {
    BaseRoute,
    BaseRouteApi,
    type AnyContext,
    type AnyRoute,
    type AnyRouter,
    type ConstrainLiteral,
    type ErrorComponentProps,
    type NotFoundRouteProps,
    type RegisteredRouter,
    type ResolveFullPath,
    type ResolveId,
    type ResolveParams,
    type RouteConstraints,
    type RouteIds,
    type RouteOptions,
} from '@tanstack/router-core';

declare module '@tanstack/router-core' {
    export interface UpdatableRouteOptionsExtensions {
        component?: () => RouteComponent;
        errorComponent?: false | null | (() => RouteComponent);
        notFoundComponent?: () => RouteComponent;
        pendingComponent?: () => RouteComponent;
        providers?: Provider[];
    }

    export interface RouteExtensions<TId extends string, TFullPath extends string> {
        // match$: MatchRoute<true, TId>;
        // match: MatchRoute<false, TId>;
        // routeContext$: RouteContextRoute<true, TId>;
        // routeContext: RouteContextRoute<false, TId>;
        // search$: SearchRoute<true, TId>;
        // search: SearchRoute<false, TId>;
        // params$: ParamsRoute<true, TId>;
        // params: ParamsRoute<false, TId>;
        // loaderDeps$: LoaderDepsRoute<true, TId>;
        // loaderDeps: LoaderDepsRoute<false, TId>;
        // loaderData$: LoaderDataRoute<true, TId>;
        // loaderData: LoaderDataRoute<false, TId>;
    }
}

export type RouteComponent<TComponent extends object = object> = Type<TComponent>;

export const ERROR_COMPONENT_CONTEXT = new InjectionToken<ErrorComponentProps>('ERROR_COMPONENT_CONTEXT');
export const NOT_FOUND_COMPONENT_CONTEXT = new InjectionToken<NotFoundRouteProps>('NOT_FOUND_COMPONENT_CONTEXT');

export function routeApi<const TId, TRouter extends AnyRouter = RegisteredRouter>(
    id: ConstrainLiteral<TId, RouteIds<TRouter['routeTree']>>,
) {
    return new RouteApi<TId, TRouter>({ id });
}

export class RouteApi<TId, TRouter extends AnyRouter = RegisteredRouter> extends BaseRouteApi<TId, TRouter> {
    /**
     * @deprecated Use the `getRouteApi` function instead.
     */
    constructor({ id }: { id: TId }) {
        super({ id });
    }
}

export class Route<
    in out TParentRoute extends RouteConstraints['TParentRoute'] = AnyRoute,
    in out TPath extends RouteConstraints['TPath'] = '/',
    in out TFullPath extends RouteConstraints['TFullPath'] = ResolveFullPath<TParentRoute, TPath>,
    in out TCustomId extends RouteConstraints['TCustomId'] = string,
    in out TId extends RouteConstraints['TId'] = ResolveId<TParentRoute, TCustomId, TPath>,
    in out TSearchValidator = undefined,
    in out TParams = ResolveParams<TPath>,
    in out TRouterContext = AnyContext,
    in out TRouteContextFn = AnyContext,
    in out TBeforeLoadFn = AnyContext,
    in out TLoaderDeps extends Record<string, any> = {},
    in out TLoaderFn = undefined,
    in out TChildren = unknown,
    in out TFileRouteTypes = unknown,
> extends BaseRoute<
    TParentRoute,
    TPath,
    TFullPath,
    TCustomId,
    TId,
    TSearchValidator,
    TParams,
    TRouterContext,
    TRouteContextFn,
    TBeforeLoadFn,
    TLoaderDeps,
    TLoaderFn,
    TChildren,
    TFileRouteTypes
> {
    /**
     * @deprecated Use the `createRoute` function instead.
     */
    constructor(
        options?: RouteOptions<
            TParentRoute,
            TId,
            TCustomId,
            TFullPath,
            TPath,
            TSearchValidator,
            TParams,
            TLoaderDeps,
            TLoaderFn,
            TRouterContext,
            TRouteContextFn,
            TBeforeLoadFn
        >,
    ) {
        super(options);
    }
}

export function createRoute<
    TParentRoute extends RouteConstraints['TParentRoute'] = AnyRoute,
    TPath extends RouteConstraints['TPath'] = '/',
    TFullPath extends RouteConstraints['TFullPath'] = ResolveFullPath<TParentRoute, TPath>,
    TCustomId extends RouteConstraints['TCustomId'] = string,
    TId extends RouteConstraints['TId'] = ResolveId<TParentRoute, TCustomId, TPath>,
    TSearchValidator = undefined,
    TParams = ResolveParams<TPath>,
    TRouteContextFn = AnyContext,
    TBeforeLoadFn = AnyContext,
    TLoaderDeps extends Record<string, any> = {},
    TLoaderFn = undefined,
    TChildren = unknown,
>(
    options: RouteOptions<
        TParentRoute,
        TId,
        TCustomId,
        TFullPath,
        TPath,
        TSearchValidator,
        TParams,
        TLoaderDeps,
        TLoaderFn,
        AnyContext,
        TRouteContextFn,
        TBeforeLoadFn
    >,
): Route<
    TParentRoute,
    TPath,
    TFullPath,
    TCustomId,
    TId,
    TSearchValidator,
    TParams,
    AnyContext,
    TRouteContextFn,
    TBeforeLoadFn,
    TLoaderDeps,
    TLoaderFn,
    TChildren,
    unknown
> {
    if (options.loader) {
        options.loader = runFnInInjectionContext(options.loader);
    }

    if (options.shouldReload && typeof options.shouldReload === 'function') {
        options.shouldReload = runFnInInjectionContext(options.shouldReload);
    }

    if (options.beforeLoad) {
        options.beforeLoad = runFnInInjectionContext(options.beforeLoad);
    }

    return new Route<
        TParentRoute,
        TPath,
        TFullPath,
        TCustomId,
        TId,
        TSearchValidator,
        TParams,
        AnyContext,
        TRouteContextFn,
        TBeforeLoadFn,
        TLoaderDeps,
        TLoaderFn,
        TChildren,
        unknown
    >(options);
}

function runFnInInjectionContext<TFn extends (...args: any[]) => any>(fn: TFn) {
    const originalFn = fn;
    return (...args: Parameters<TFn>) => {
        const { context, location, route } = args[0];
        const routeInjector = context.getRouteInjector(route?.id || location.href);
        return runInInjectionContext(routeInjector, originalFn.bind(null, ...args));
    };
}
