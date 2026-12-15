-- The people who sign in, remembered by their Supabase user id with the name and email Accountable last saw,
-- and who added and who last changed each record. Sample data has no one in added_by or changed_by.

create table people (
    id uuid primary key,
    display_name varchar(255) not null,
    email varchar(255) not null
);

alter table organizations add column added_by uuid;
alter table organizations add column changed_by uuid;
alter table organizations add constraint organizations_added_by_fk foreign key (added_by) references people (id);
alter table organizations add constraint organizations_changed_by_fk foreign key (changed_by) references people (id);

alter table contacts add column added_by uuid;
alter table contacts add column changed_by uuid;
alter table contacts add constraint contacts_added_by_fk foreign key (added_by) references people (id);
alter table contacts add constraint contacts_changed_by_fk foreign key (changed_by) references people (id);

alter table deals add column added_by uuid;
alter table deals add column changed_by uuid;
alter table deals add constraint deals_added_by_fk foreign key (added_by) references people (id);
alter table deals add constraint deals_changed_by_fk foreign key (changed_by) references people (id);

alter table activities add column added_by uuid;
alter table activities add column changed_by uuid;
alter table activities add constraint activities_added_by_fk foreign key (added_by) references people (id);
alter table activities add constraint activities_changed_by_fk foreign key (changed_by) references people (id);
