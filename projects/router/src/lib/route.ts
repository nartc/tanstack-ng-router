import { Type } from '@angular/core';

export type RouteComponent<TComponent extends object = object> = Type<TComponent>;
