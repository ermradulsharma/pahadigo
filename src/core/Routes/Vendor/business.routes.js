import BusinessController from '@/core/Controllers/Vendor/BusinessController.js';
import BusinessDocumentController from '@/core/Controllers/Vendor/BusinessDocumentController.js';
import BusinessClosuresController from '@/core/Controllers/Vendor/BusinessClosuresController.js';
import CategoryController from '@/core/Controllers/Vendor/CategoryController.js';
import BankController from '@/core/Controllers/Vendor/BankController.js';
import Router from '@/core/Routes/Router.js';
import { wrap } from '@/core/Routes/helpers.js';
import { schemas } from '@/core/Helpers/validation.js';

export default [
    ...Router.group({ prefix: '/business' }, [
        ...Router.group({ prefix: '/profile' }, [
            { method: 'GET', path: '/', handler: wrap(() => BusinessController, 'getProfile') },
            { method: 'POST', path: '/create', schema: schemas.businessProfile, handler: wrap(() => BusinessController, 'createProfile') },
            { method: 'PATCH', path: '/update/:id', schema: schemas.businessProfile, handler: wrap(() => BusinessController, 'updateProfile') },
            { method: 'PATCH', path: '/deactivate/:id', schema: schemas.businessProfileDeactivate, handler: wrap(() => BusinessController, 'updateBusinessProfileStatus') },
            { method: 'PATCH', path: '/activate/:id', schema: schemas.businessProfileActivate, handler: wrap(() => BusinessController, 'updateBusinessProfileStatus') },
            { method: 'PATCH', path: '/status/:id', schema: schemas.businessOperatingStatus, handler: wrap(() => BusinessController, 'updateOperatingStatus') },
            { method: 'DELETE', path: '/delete/:id', schema: schemas.businessProfileDelete, handler: wrap(() => BusinessController, 'deleteProfile') },
        ]),
        ...Router.group({ prefix: '/documents' }, [
            { method: 'GET', path: '/', handler: wrap(() => BusinessDocumentController, 'getDocuments') },
            { method: 'POST', path: '/upload', schema: schemas.businessDocument, handler: wrap(() => BusinessDocumentController, 'uploadDocuments') },
            { method: 'PATCH', path: '/update', schema: schemas.businessDocument, handler: wrap(() => BusinessDocumentController, 'updateDocument') },
            { method: 'DELETE', path: '/delete', schema: schemas.businessDocument, handler: wrap(() => BusinessDocumentController, 'deleteDocument') },
        ]),
        ...Router.group({ prefix: '/closures' }, [
            { method: 'GET', path: '/', handler: wrap(() => BusinessClosuresController, 'getClosures') },
            { method: 'POST', path: '/', schema: schemas.businessClosure, handler: wrap(() => BusinessClosuresController, 'createClosurePeriods') },
            { method: 'PATCH', path: '/:id', schema: schemas.businessClosure, handler: wrap(() => BusinessClosuresController, 'updateClosurePeriods') },
            { method: 'DELETE', path: '/:id', schema: schemas.accountDelete, handler: wrap(() => BusinessClosuresController, 'deleteClosurePeriods') },
        ]),
        ...Router.group({ prefix: '/category' }, [
            { method: 'GET', path: '/', handler: wrap(() => CategoryController, 'getCategories') },
            { method: 'POST', path: '/', schema: schemas.categoryAssignment, handler: wrap(() => CategoryController, 'assignCategory') },
            { method: 'GET', path: '/eligible', handler: wrap(() => CategoryController, 'getEligibleCategories') },
            { method: 'GET', path: '/requirements/:slug', handler: wrap(() => CategoryController, 'getCategoryRequirements') },
            { method: 'DELETE', path: '/:slug', schema: schemas.deleteAction, handler: wrap(() => CategoryController, 'removeCategory') },

            ...Router.group({ prefix: '/documents' }, [
                { method: 'GET', path: '/:slug', handler: wrap(() => CategoryController, 'getCategoryDocuments') },
                { method: 'POST', path: '/upload/:slug', schema: schemas.businessDocument, handler: wrap(() => CategoryController, 'uploadDocuments') },
                { method: 'GET', path: '/uploaded/:slug', handler: wrap(() => CategoryController, 'getUploadedDocuments') },
            ]),
        ]),
    ]),
    ...Router.group({ prefix: '/bank' }, [
        { method: 'GET', path: '/', handler: wrap(() => BankController, 'getBankDetails') },
        { method: 'POST', path: '/create', schema: schemas.bankDetails, handler: wrap(() => BankController, 'createBankDetails') },
        { method: 'PATCH', path: '/update', schema: schemas.bankDetails, handler: wrap(() => BankController, 'updateBankDetails') },
        { method: 'DELETE', path: '/delete', schema: schemas.deleteAction, handler: wrap(() => BankController, 'deleteBankDetails') },
    ]),
];
