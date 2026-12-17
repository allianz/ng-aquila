import { Injectable, Compiler } from '@angular/core';
import { BaseLazyLoadingService } from '@allianz/ngx-docs-ui';

@Injectable({ providedIn: 'root' })
export class LazyLoadingService implements BaseLazyLoadingService {

    constructor(private readonly compiler: Compiler) {}

    getComponent(id: string, moduleId: string) {
        return this.load(moduleId).then((moduleClass: any) => {
            return this.compiler.compileModuleAsync(moduleClass).then(ngModuleFactory => {
                const componentType = moduleClass.components()[id];

                return { componentFactory: { componentType }, ngModuleFactory };
            });
        });
    }

    load(moduleId: string): Promise<any> {
        switch (moduleId) {
            case 'accessibility': return import('../examples/accessibility/accessibility-examples.module').then(m => m.AccessibilityExamplesModule);
            case 'accordion': return import('../examples/accordion/accordion-examples.module').then(m => m.AccordionExamplesModule);
            case 'action': return import('../examples/action/action-examples.module').then(m => m.ActionExamplesModule);
            case 'ag-grid': return import('../examples/ag-grid/ag-grid-examples.module').then(m => m.HeadlineExamplesModule);
            case 'autocomplete': return import('../examples/autocomplete/autocomplete-examples.module').then(m => m.AutocompleteExamplesModule);
            case 'avatar': return import('../examples/avatar/avatar-examples.module').then(m => m.AvatarExamplesModule);
            case 'badge': return import('../examples/badge/badge-examples.module').then(m => m.BadgeExamplesModule);
            case 'breadcrumb': return import('../examples/breadcrumb/breadcrumb-examples.module').then(m => m.BreadcrumbExamplesModule);
            case 'button': return import('../examples/button/button-examples.module').then(m => m.ButtonExamplesModule);
            case 'card': return import('../examples/card/card-examples.module').then(m => m.CardExamplesModule);
            case 'checkbox': return import('../examples/checkbox/checkbox-examples.module').then(m => m.CheckboxExamplesModule);
            case 'circle-toggle': return import('../examples/circle-toggle/circle-toggle-examples.module').then(m => m.CircleExamplesModule);
            case 'code-input': return import('../examples/code-input/code-input-examples.module').then(m => m.CodeExamplesModule);
            case 'comparison-table': return import('../examples/comparison-table/comparison-table-examples.module').then(m => m.ComparisonExamplesModule);
            case 'context-menu': return import('../examples/context-menu/context-menu-examples.module').then(m => m.ContextExamplesModule);
            case 'copytext': return import('../examples/copytext/copytext-examples.module').then(m => m.CopytextExamplesModule);
            case 'currency-input': return import('../examples/currency-input/currency-input-examples.module').then(m => m.CurrencyInputExamplesModule);
            case 'data-display': return import('../examples/data-display/data-display-examples.module').then(m => m.DataDisplayExamplesModule);
            case 'datefield': return import('../examples/datefield/datefield-examples.module').then(m => m.DatefieldExamplesModule);
            case 'divider': return import('../examples/divider/divider-examples.module').then(m => m.DividerExamplesModule);
            case 'dropdown': return import('../examples/dropdown/dropdown-examples.module').then(m => m.DropdownExamplesModule);
            case 'dynamic-table': return import('../examples/dynamic-table/dynamic-table-examples.module').then(m => m.DynamicExamplesModule);
            case 'error': return import('../examples/error/error-examples.module').then(m => m.ErrorExamplesModule);
            case 'eyebrow': return import('../examples/eyebrow/eyebrow-examples.module').then(m => m.EyebrowExamplesModule);
            case 'file-uploader': return import('../examples/file-uploader/file-uploader-examples.module').then(m => m.FileExamplesModule);
            case 'focus': return import('../examples/focus/focus-examples.module').then(m => m.FocusExamplesModule);
            case 'footer': return import('../examples/footer/footer-examples.module').then(m => m.FooterExamplesModule);
            case 'formfield': return import('../examples/formfield/formfield-examples.module').then(m => m.FormfieldExamplesModule);
            case 'grid': return import('../examples/grid/grid-examples.module').then(m => m.GridExamplesModule);
            case 'header': return import('../examples/header/header-examples.module').then(m => m.HeaderExamplesModule);
            case 'headline': return import('../examples/headline/headline-examples.module').then(m => m.HeadlineExamplesModule);
            case 'icon': return import('../examples/icon/icon-examples.module').then(m => m.IconExamplesModule);
            case 'image': return import('../examples/image/image-examples.module').then(m => m.ImageExamplesModule);
            case 'indicator': return import('../examples/indicator/indicator-examples.module').then(m => m.IndicatorExamplesModule);
            case 'info-icon': return import('../examples/info-icon/info-icon-examples.module').then(m => m.InfoIconExamplesModule);
            case 'input': return import('../examples/input/input-examples.module').then(m => m.InputExamplesModule);
            case 'label': return import('../examples/label/label-examples.module').then(m => m.LabelExamplesModule);
            case 'layout': return import('../examples/layout/layout-examples.module').then(m => m.LayoutExamplesModule);
            case 'licence-plate': return import('../examples/licence-plate/licence-plate-examples.module').then(m => m.LicencePlateExamplesModule);
            case 'link': return import('../examples/link/link-examples.module').then(m => m.LinkExamplesModule);
            case 'list': return import('../examples/list/list-examples.module').then(m => m.ListExamplesModule);
            case 'mask': return import('../examples/mask/mask-examples.module').then(m => m.MaskExamplesModule);
            case 'menu': return import('../examples/menu/menu-examples.module').then(m => m.MenuExamplesModule);
            case 'message': return import('../examples/message/message-examples.module').then(m => m.MessageExamplesModule);
            case 'modal': return import('../examples/modal/modal-examples.module').then(m => m.ModalExamplesModule);
            case 'natural-language-form': return import('../examples/natural-language-form/natural-language-form-examples.module').then(m => m.NaturalExamplesModule);
            case 'notification-panel': return import('../examples/notification-panel/notification-panel-examples.module').then(m => m.NotificationExamplesModule);
            case 'number-stepper': return import('../examples/number-stepper/number-stepper-examples.module').then(m => m.NumberExamplesModule);
            case 'overlay': return import('../examples/overlay/overlay-examples.module').then(m => m.OverlayExamplesModule);
            case 'page-search': return import('../examples/page-search/page-search-examples.module').then(m => m.PageExamplesModule);
            case 'pagination': return import('../examples/pagination/pagination-examples.module').then(m => m.PaginationExamplesModule);
            case 'patterns-blog': return import('../examples/patterns-blog/patterns-blog-examples.module').then(m => m.PatternExamplesModule);
            case 'phone-input': return import('../examples/phone-input/phone-input-examples.module').then(m => m.PhoneInputExamplesModule);
            case 'popover': return import('../examples/popover/popover-examples.module').then(m => m.PopoverExamplesModule);
            case 'price': return import('../examples/price/price-examples.module').then(m => m.PriceExamplesModule);
            case 'product-tile': return import('../examples/product-tile/product-tile-examples.module').then(m => m.ProductTileExamplesModule);
            case 'progress-indicator': return import('../examples/progress-indicator/progress-indicator-examples.module').then(m => m.ProgressIndicatorExamplesModule);
            case 'progress-stepper': return import('../examples/progress-stepper/progress-stepper-examples.module').then(m => m.ProgressExamplesModule);
            case 'progressbar': return import('../examples/progressbar/progressbar-examples.module').then(m => m.ProgressbarExamplesModule);
            case 'radio-button': return import('../examples/radio-button/radio-button-examples.module').then(m => m.RadioExamplesModule);
            case 'radio-toggle': return import('../examples/radio-toggle/radio-toggle-examples.module').then(m => m.RadioToggleExamplesModule);
            case 'rating': return import('../examples/rating/rating-examples.module').then(m => m.RatingExamplesModule);
            case 'rtl': return import('../examples/rtl/rtl-examples.module').then(m => m.RtlExamplesModule);
            case 'selection': return import('../examples/selection/selection-examples.module').then(m => m.SelectionExamplesModule);
            case 'sidebar': return import('../examples/sidebar/sidebar-examples.module').then(m => m.SidebarExamplesModule);
            case 'sidepanel': return import('../examples/sidepanel/sidepanel-examples.module').then(m => m.SidepanelExamplesModule);
            case 'signal-button': return import('../examples/signal-button/signal-button-examples.module').then(m => m.SignalButtonExamplesModule);
            case 'slider': return import('../examples/slider/slider-examples.module').then(m => m.SliderExamplesModule);
            case 'small-stage': return import('../examples/small-stage/small-stage-examples.module').then(m => m.SmallExamplesModule);
            case 'spinner': return import('../examples/spinner/spinner-examples.module').then(m => m.SpinnerExamplesModule);
            case 'surface': return import('../examples/surface/surface-examples.module').then(m => m.SurfaceExamplesModule);
            case 'switcher': return import('../examples/switcher/switcher-examples.module').then(m => m.SwitcherExamplesModule);
            case 'table': return import('../examples/table/table-examples.module').then(m => m.TableExamplesModule);
            case 'tabs': return import('../examples/tabs/tabs-examples.module').then(m => m.TabsExamplesModule);
            case 'taglist': return import('../examples/taglist/taglist-examples.module').then(m => m.TaglistExamplesModule);
            case 'text': return import('../examples/text/text-examples.module').then(m => m.TextExamplesModule);
            case 'tile': return import('../examples/tile/tile-examples.module').then(m => m.TileExamplesModule);
            case 'timefield': return import('../examples/timefield/timefield-examples.module').then(m => m.TimefieldExamplesModule);
            case 'toggle-button': return import('../examples/toggle-button/toggle-button-examples.module').then(m => m.ToggleButtonExamplesModule);
            case 'toolbar': return import('../examples/toolbar/toolbar-examples.module').then(m => m.ToolbarExamplesModule);
            case 'tooltip': return import('../examples/tooltip/tooltip-examples.module').then(m => m.TooltipExamplesModule);
            case 'tree': return import('../examples/tree/tree-examples.module').then(m => m.TreeExamplesModule);
            case 'utils': return import('../examples/utils/utils-examples.module').then(m => m.UtilsExamplesModule);
            case 'video': return import('../examples/video/video-examples.module').then(m => m.VideoExamplesModule);
            case 'viewport': return import('../examples/viewport/viewport-examples.module').then(m => m.ViewportExamplesModule);
            case 'virtual-scroll': return import('../examples/virtual-scroll/virtual-scroll-examples.module').then(m => m.VirtualScrollExamplesModule);
            case 'web-components': return import('../examples/web-components/web-components-examples.module').then(m => m.WebComponentsExamplesModule);
            default: return Promise.resolve().then(() => null);
        }
    }
}
