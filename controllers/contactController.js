const asyncHandler = require("express-async-handler");
const Contact = require("../models/contactModel");
const { buildContactQuery } = require("../utils/contactQuery");

const EDITABLE_FIELDS = ["name", "email", "phone"];

//@desc Get all contacts
//@route GET /api/contacts
//@access private
const getContacts = asyncHandler(async (req, res) => {
    
    // Optional ?q= (search name/email/phone), ?sort=name|-createdAt, ?page=, ?limit= (max 100).
    // The body stays a plain array (backwards compatible); paging info goes in headers.
    const { filter, sort, skip, limit, page } = buildContactQuery(req.query, req.user.id);
    const [contacts, total] = await Promise.all([
        Contact.find(filter).sort(sort).skip(skip).limit(limit),
        Contact.countDocuments(filter),
    ]);
    res.set({
        "X-Total-Count": String(total),
        "X-Page": String(page),
        "X-Total-Pages": String(Math.max(1, Math.ceil(total / limit))),
    });
    res.status(200).json(contacts);
});

//@desc Create New contacts
//@route POST /api/contacts
//@access private
const createContact = asyncHandler(async (req, res) => {
    const{name, email, phone} = req.body;
    if(!name||!phone||!email)   {
        res.status(400);
        throw new Error("ALL FIELDS ARE MANDATORY!!! ")
    }

    const contact= await Contact.create({
        name,
        email,
        phone,
        user_id: req.user.id
    });
    res.status(201).json(contact);
});

//@desc Get contact
//@route GET /api/contacts/:id
//@access private
const getContact = asyncHandler(async (req, res) => {
    const contact = await Contact.findById(req.params.id);
    if(!contact){
        res.status(404);
        throw new Error("contact not Found");
    }
    if(contact.user_id.toString() !== req.user.id){
        res.status(403);
        throw new Error("User doesnt have the permision to do this!");
    }
    res.status(200).json(contact);
});

//@desc Update Contact
//@route PUT /api/contacts/:id
//@access private
const updateContact = asyncHandler(async (req, res) => {
    const contact = await Contact.findById(req.params.id);
    if(!contact){
        res.status(404);
        throw new Error("contact not Found");
    }

    if(contact.user_id.toString() !==req.user.id){
        res.status(403);
        throw new Error("User doesnt have the permision to do this!");
    }


    // whitelist: passing req.body straight through let a client overwrite user_id and hand the contact to someone else
    const changes = Object.fromEntries(EDITABLE_FIELDS.filter((f) => req.body[f] !== undefined).map((f) => [f, req.body[f]]));
    const updatedContact = await Contact.findByIdAndUpdate(req.params.id, changes, { new: true, runValidators: true });
    res.status(200).json(updatedContact);
});

//@desc Delete Contact
//@route DELETE /api/contacts/:id
//@access private
const deleteContact = asyncHandler(async (req, res) => {
    const contact = await Contact.findById(req.params.id);
    if(!contact){
        res.status(404);
        throw new Error("contact not Found");
    }

    if(contact.user_id.toString() !==req.user.id){
        res.status(403);
        throw new Error("User doesnt have the permision to do this!");
    }

    await Contact.deleteOne({_id: req.params.id});
    res.status(200).json(contact);
});


module.exports = { getContacts, createContact, getContact, updateContact, deleteContact };